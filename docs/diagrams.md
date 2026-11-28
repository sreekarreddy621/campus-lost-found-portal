# CampusFind system diagrams

These diagrams describe the current source code. Update them if the design changes.

## Architecture

```mermaid
flowchart LR
  Student[Student browser] -->|HTML CSS JavaScript| Web[Express static site]
  Admin[Admin browser] -->|HTML CSS JavaScript| Web
  Web -->|JSON REST API and multipart image upload| API[Express API]
  API --> Auth[JWT and role checks]
  API --> Models[Mongoose models]
  Models --> DB[(MongoDB Users Items Claims)]
  API --> Files[Uploads directory]
```

## Main workflow

```mermaid
flowchart TD
  Start([Open CampusFind]) --> Browse[Search and filter listings]
  Browse -->|Student registers or logs in| Login[Receive JWT]
  Login --> Report[Enter lost/found report]
  Report --> Duplicate{Matching name, category and location?}
  Duplicate -->|Yes| Review[Review similar listings]
  Review -->|Continue| Save[Save listing]
  Duplicate -->|No| Save
  Save --> Board[Listing appears on community board]
  Board --> Claim[Another student submits a claim]
  Claim --> Owner[Listing owner reviews claim]
  Owner -->|Approve| Resolved[Listing marked claimed; other pending claims rejected]
  Owner -->|Reject| Board
  Admin[Administrator] --> Moderate[Review listings, claims and statistics]
```

## Database relationships

```mermaid
erDiagram
  USER ||--o{ ITEM : reports
  USER ||--o{ CLAIM : submits
  ITEM ||--o{ CLAIM : receives
  USER {
    ObjectId _id PK
    string name
    string email UK
    string password_hash
    string role
    datetime createdAt
  }
  ITEM {
    ObjectId _id PK
    ObjectId reportedBy FK
    string title
    string type
    string category
    string description
    string location
    datetime date
    string image
    string status
    datetime createdAt
  }
  CLAIM {
    ObjectId _id PK
    ObjectId item FK
    ObjectId claimant FK
    string message
    string status
    datetime createdAt
  }
```
