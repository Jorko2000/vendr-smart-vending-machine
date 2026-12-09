.PHONY: up down logs ps test clean

up:
	docker compose up --build -d

down:
	docker compose down

logs:
	docker compose logs -f --tail=100

ps:
	docker compose ps

test:
	cd backend && mvn test
	cd catalog-mock && python -m pytest
	cd frontend && npm test
	cd admin && npm run build

clean:
	docker compose down --remove-orphans
