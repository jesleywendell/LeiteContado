COMPOSE := docker compose
ALL_PROFILES := --profile dev --profile test --profile tunnel
TUNNEL_URL := https://[a-z0-9-]*\.trycloudflare\.com

.PHONY: up dev test tunnel down

up:
	$(COMPOSE) up -d --build
	@echo "Abra http://localhost:8080"

dev:
	$(COMPOSE) --profile dev up dev

test:
	$(COMPOSE) --profile test run --rm --build test

tunnel:
	$(COMPOSE) --profile tunnel up -d --build
	@echo "Esperando o endereço público..."
	@url=""; for attempt in $$(seq 1 30); do \
		url=$$($(COMPOSE) --profile tunnel logs tunnel 2>&1 | grep -o "$(TUNNEL_URL)" | grep -v "//api\." | tail -n 1); \
		[ -n "$$url" ] && $(COMPOSE) --profile tunnel logs tunnel 2>&1 | grep -q "Registered tunnel connection" && break; \
		sleep 1; \
	done; \
	if [ -n "$$url" ]; then echo "Abra no celular: $$url"; \
		echo "O endereço novo pode levar um ou dois minutos para começar a abrir."; \
	else echo "O endereço ainda não saiu. Veja: docker compose logs tunnel"; exit 1; fi

down:
	$(COMPOSE) $(ALL_PROFILES) down
