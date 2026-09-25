# Messagerie temps réel : Spring Boot et WebSockets

Application de chat en temps réel développée avec **Java Spring Boot**. Les messages sont échangés instantanément entre utilisateurs grâce aux **WebSockets**, tandis qu'une **API REST** gère les opérations classiques ([ex. création d'utilisateurs, historique des messages, liste des salons]).

![Aperçu de l'application](docs/demo.png)
<!-- Ajoute une capture d'écran ou un GIF montrant deux utilisateurs qui discutent -->

## Fonctionnalités

- Envoi et réception de messages en temps réel
- [Salons de discussion / messages privés]
- [Historique des messages consultable via l'API REST]
- [Notification de connexion et déconnexion des utilisateurs]
<!-- Garde uniquement ce que ton application fait réellement -->

## Architecture

```mermaid
flowchart LR
    C1[Client A] <-->|WebSocket| S[Serveur Spring Boot]
    C2[Client B] <-->|WebSocket| S
    C1 -->|HTTP REST| S
    S --> DB[(Base de données)]
```

L'application combine deux modes de communication, chacun adapté à un usage.

**WebSockets pour le temps réel.** Une connexion persistante est ouverte entre chaque client et le serveur, ce qui permet de diffuser un message à tous les destinataires dès son envoi, sans que le client ait à interroger le serveur en boucle. [Si tu utilises STOMP : les messages sont routés via le protocole STOMP, les clients s'abonnant à des « topics » comme `/topic/[nom]`.]

**API REST pour le reste.** Les opérations qui ne nécessitent pas de temps réel (récupérer l'historique, lister les salons…) passent par des endpoints HTTP classiques.

## Technologies

| Rôle | Outil |
|---|---|
| Langage | Java [version] |
| Framework | Spring Boot [version] |
| Temps réel | Spring WebSocket [+ STOMP] |
| API | Spring Web (REST) |
| Persistance | [ex. Spring Data JPA, H2 / MySQL / PostgreSQL] |
| Build | [Maven / Gradle] |
| Front-end | [ex. HTML/JS, SockJS] |

## Endpoints

### WebSocket

| Destination | Rôle |
|---|---|
| `/ws` | Point de connexion WebSocket |
| `/app/[chat.send]` | Envoi d'un message |
| `/topic/[messages]` | Réception des messages diffusés |

### API REST

| Méthode | Endpoint | Description |
|---|---|---|
| GET | `/api/[messages]` | [Récupère l'historique des messages] |
| POST | `/api/[users]` | [Crée un utilisateur] |
<!-- Remplace par tes vrais endpoints -->

## Installation

**Prérequis :** Java [version] et [Maven / Gradle].

```bash
# Cloner le dépôt
git clone https://github.com/amadou05bah/[nom-du-depot].git
cd [nom-du-depot]

# Lancer l'application
./mvnw spring-boot:run
```

L'application est ensuite accessible sur `http://localhost:8080`. Pour tester le temps réel, ouvre deux onglets de navigateur et envoie un message depuis l'un d'eux.

## Structure du projet

```
src/main/java/[package]/
├── config/        # Configuration WebSocket
├── controller/    # Contrôleurs REST et WebSocket
├── model/         # Entités (Message, User...)
├── repository/    # Accès aux données
└── service/       # Logique métier
```
<!-- Adapte cette arborescence à ton vrai projet -->

## Limites et améliorations possibles

- [ex. Pas d'authentification des utilisateurs : ajout possible avec Spring Security]
- [ex. Messages non chiffrés]
- Pistes : conteneurisation avec Docker, tests d'intégration, déploiement sur un serveur

## Auteur

**Amadou Bah** – Étudiant ingénieur Data & IA, INSA Rennes
[LinkedIn](https://www.linkedin.com/in/amadou-bah) · [GitHub](https://github.com/amadou05bah)
