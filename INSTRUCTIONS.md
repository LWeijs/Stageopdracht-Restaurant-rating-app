# Instructions
Make an API using nest.js with TypeORM and Swagger documentation, using TypeScript. For the database, use SQLite, so no docker shenanigans necessary.

You do not need to make any kind of frontend for this project.

## Assignment
I have provided a datamodel, see `/diagram/datamodel.puml`.

See `CASUS.md` for the assignment description.


## Approach to dev
Use a controller-service-repository approach, utilizing TypeORM.

Use a feature-based folder structure.

Use DTO's and Entities. Keep typing strict.

Use a Test Driven Development approach. First I want you to make test using Vitest. Do this for each enpoint you will be making. Make sure all tests succeed before considering a feature to be done.

Write the tests for both e2e and component. Place the component tests inside the feature folder, and place the e2e in a different folder. Also add a command for running both of these.  

Do not write comments, if something needs explaining, explain it in the chat.

If any questions come up, feel free to ask.
