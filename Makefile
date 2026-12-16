# ==============================================================================
# SIGMA - Makefile simplificado de Operaciones y Desarrollo
# Uso general: make <comando> [ENV=dev|test|prod] [SVC=api|web] [PROFILE=local-db]
# ==============================================================================

SHELL := /bin/bash
.DEFAULT_GOAL := help

# Entorno por defecto seguro: dev (nunca toca prod por accidente)
ENV     ?= dev
SVC     ?=
PROFILE ?=

ifeq ($(ENV),dev)
  COMPOSE_FILE := compose.yml
  REQ_ENV_FILE := .env
  ENV_FILE     := $(if $(wildcard .env),.env,.env.example)
  EXT_NETWORK  :=
else ifeq ($(ENV),test)
  COMPOSE_FILE := compose.test.yml
  REQ_ENV_FILE := .env.test
  ENV_FILE     := $(if $(wildcard .env.test),.env.test,.env.test.example)
  EXT_NETWORK  := sigma-network
else ifeq ($(ENV),prod)
  COMPOSE_FILE := compose.prod.yml
  REQ_ENV_FILE := .env
  ENV_FILE     := $(if $(wildcard .env),.env,.env.example)
  EXT_NETWORK  := infraestructura-network
else
  $(error ENV inválido: "$(ENV)". Valores permitidos: dev, test, prod)
endif

COMPOSE_PROFILE := $(if $(PROFILE),--profile $(PROFILE),)
COMPOSE         := docker compose --env-file $(ENV_FILE) -f $(COMPOSE_FILE) $(COMPOSE_PROFILE)

# Colores
GREEN  := \033[0;32m
RED    := \033[0;31m
YELLOW := \033[0;33m
BLUE   := \033[0;34m
CYAN   := \033[0;36m
RESET  := \033[0m

# ------------------------------------------------------------------------------
# Ayuda
# ------------------------------------------------------------------------------

.PHONY: help
help: ## Muestra esta ayuda
	@printf "$(BLUE)============================================================$(RESET)\n"
	@printf "$(BLUE)                   SIGMA - Comandos Make                    $(RESET)\n"
	@printf "$(BLUE)============================================================$(RESET)\n"
	@printf "Uso: $(CYAN)make <comando> [ENV=dev|test|prod] [SVC=api|web]$(RESET)\n"
	@printf "     Entorno actual por defecto: $(GREEN)ENV=$(ENV)$(RESET)\n\n"
	@awk 'BEGIN {FS = ":.*?## "} \
		/^##@/ { printf "\n$(YELLOW)%s$(RESET)\n", substr($$0, 5) } \
		/^[a-zA-Z_-]+:.*?## / { printf "  $(GREEN)%-14s$(RESET) %s\n", $$1, $$2 }' $(MAKEFILE_LIST)
	@printf "\n$(YELLOW)Ejemplos:$(RESET)\n"
	@printf "  make up                        # Levanta dev local\n"
	@printf "  make up PROFILE=local-db       # Levanta dev + PostgreSQL local\n"
	@printf "  make up ENV=test               # Despliega test (.env.test)\n"
	@printf "  make up ENV=prod               # Despliega producción (.env)\n"
	@printf "  make up ENV=prod SVC=api       # Reconstruye y despliega solo API en prod\n"
	@printf "  make logs ENV=prod SVC=api     # Logs en vivo de la API en prod\n\n"

##@ Docker (ENV=dev|test|prod, SVC=api|web opcional)

.PHONY: up
up: _prepare-env _prepare-network ## Levanta/despliega el stack (build + up -d)
	@printf "$(YELLOW)[$(ENV)] Validando $(COMPOSE_FILE)...$(RESET)\n"
	@$(COMPOSE) config --quiet
	@printf "$(YELLOW)[$(ENV)] Levantando $(if $(SVC),$(SVC),todo el stack)...$(RESET)\n"
	$(COMPOSE) up -d --build --remove-orphans $(SVC)
	@printf "$(GREEN)[$(ENV)] Stack activo.$(RESET)\n"
	@if [ "$(ENV)" = "dev" ]; then \
		printf "  - API: http://localhost:8080/swagger-ui.html\n"; \
		printf "  - Web: http://localhost:3000\n"; \
	fi

.PHONY: down
down: ## Detiene y elimina los contenedores del stack
	@printf "$(YELLOW)[$(ENV)] Deteniendo stack...$(RESET)\n"
	$(COMPOSE) down

.PHONY: restart
restart: ## Reinicia todos los servicios o uno específico (SVC=api|web)
	@printf "$(YELLOW)[$(ENV)] Reiniciando $(if $(SVC),$(SVC),stack)...$(RESET)\n"
	$(COMPOSE) restart $(SVC)

.PHONY: logs
logs: ## Muestra logs en vivo (opcional: SVC=api|web)
	$(COMPOSE) logs -f $(SVC)

.PHONY: ps
ps: ## Muestra el estado de los contenedores del entorno
	$(COMPOSE) ps

##@ Calidad y Build

.PHONY: check
check: ## Valida los 3 archivos compose*.yml (sin exponer secretos)
	@printf "$(YELLOW)Validando los 3 stacks Docker Compose...$(RESET)\n"
	@docker compose --env-file $(if $(wildcard .env),.env,.env.example) -f compose.yml config --quiet
	@docker compose --env-file $(if $(wildcard .env.test),.env.test,.env.test.example) -f compose.test.yml config --quiet
	@docker compose --env-file $(if $(wildcard .env),.env,.env.example) -f compose.prod.yml config --quiet
	@printf "$(GREEN)Los 3 stacks son válidos.$(RESET)\n"

.PHONY: test
test: ## Ejecuta tests de API (Maven) y lint + tests de Web (pnpm)
	@printf "$(YELLOW)Ejecutando tests de API...$(RESET)\n"
	cd apps/api && ./mvnw test
	@printf "$(YELLOW)Ejecutando lint y tests de Web...$(RESET)\n"
	pnpm --filter web lint && pnpm --filter web test

.PHONY: build-web
build-web: ## Compila el frontend Web localmente
	@printf "$(YELLOW)Compilando frontend Web...$(RESET)\n"
	pnpm --filter web install --frozen-lockfile && pnpm --filter web build

##@ Mantenimiento

.PHONY: clean
clean: ## Limpia imágenes/contenedores sin uso (VOLUMES=1 CONFIRM=YES borra volúmenes)
	@if [ "$(VOLUMES)" = "1" ]; then \
		if [ "$(CONFIRM)" != "YES" ]; then \
			printf "$(RED)ERROR: borrar volúmenes es destructivo. Ejecuta: make clean VOLUMES=1 CONFIRM=YES$(RESET)\n"; \
			exit 1; \
		fi; \
		printf "$(RED)Limpiando Docker incluyendo volúmenes (CONFIRM=YES)...$(RESET)\n"; \
		docker system prune -af --volumes; \
	else \
		printf "$(YELLOW)Limpiando imágenes y contenedores detenidos (sin volúmenes)...$(RESET)\n"; \
		docker system prune -af; \
	fi

# ------------------------------------------------------------------------------
# Helpers internos (ocultos en make help)
# ------------------------------------------------------------------------------

.PHONY: _prepare-env _prepare-network
_prepare-env:
ifeq ($(ENV),dev)
	@if [ ! -f .env ]; then \
		printf "$(YELLOW)[dev] Creando .env desde .env.example...$(RESET)\n"; \
		cp .env.example .env; \
	fi
else
	@if [ ! -f "$(REQ_ENV_FILE)" ]; then \
		printf "$(RED)ERROR: no existe $(REQ_ENV_FILE). Créalo con valores reales antes de desplegar en $(ENV).$(RESET)\n"; \
		exit 1; \
	fi
	@if grep -Eq '^[[:space:]]*(DB_PASSWORD|KEYCLOAK_CLIENT_SECRET|FLOWABLE_PASSWORD)[[:space:]]*=[[:space:]]*(change-me|postgres|)[[:space:]]*$$' "$(REQ_ENV_FILE)"; then \
		printf "$(RED)ERROR: $(REQ_ENV_FILE) contiene valores de ejemplo (change-me/postgres/vacío).$(RESET)\n"; \
		exit 1; \
	fi
endif

_prepare-network:
ifneq ($(EXT_NETWORK),)
	@if ! docker network ls --format '{{.Name}}' | grep -wq "$(EXT_NETWORK)"; then \
		printf "$(YELLOW)[$(ENV)] Creando red externa $(EXT_NETWORK)...$(RESET)\n"; \
		docker network create "$(EXT_NETWORK)"; \
	fi
endif

# ------------------------------------------------------------------------------
# Aliases silenciosos de compatibilidad (no aparecen en make help)
# ------------------------------------------------------------------------------

.PHONY: validate-compose deploy deploy-api deploy-web deploy-test dev-up dev-down test-api lint-web
validate-compose: check
deploy:
	@$(MAKE) up ENV=prod
deploy-api:
	@$(MAKE) up ENV=prod SVC=api
deploy-web:
	@$(MAKE) up ENV=prod SVC=web
deploy-test:
	@$(MAKE) up ENV=test
dev-up:
	@$(MAKE) up ENV=dev
dev-down:
	@$(MAKE) down ENV=dev
test-api:
	cd apps/api && ./mvnw test
lint-web:
	pnpm --filter web lint
