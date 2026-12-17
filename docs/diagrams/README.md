# Tile Quest build diagrams

These six SVG diagrams describe the implemented API and database, not the original proposal. SVG keeps the drawings readable at different sizes and editable as source.

- [Use cases](use-case.svg): player, host, admin, and Library Game Hub actions.
- [Class/domain model](class.svg): current Sequelize entities and associations.
- [Answer sequence](sequence.svg): server-side question retrieval and answer submission.
- [Gameplay activity](activity.svg): validation, scoring, persistence, and completion flow.
- [Entity relationship diagram](erd.svg): active tables and the retained legacy schema.
- [Request architecture](architecture.svg): Express request path through persistence and external actors.

The four legacy tables are present in the database but are not loaded as current Sequelize models.
