---
author: Iris
narrator: iris
---

# Installation guide

## Start at the repository root

If you can hear this on the opening screen, your web server is already doing its job. For next time, open the cloned repository in Visual Studio Code. Serve the folder containing the root index.html with Live Server. Open the local address it gives you. Stay out of the A2 folder.

Read the warning and the licences on this page. This is an experimental laboratory. Use invented examples and keep personal details and secrets out of experiments. A3 stores connection settings, including the password, in plain text in this browser’s local storage. Use a dedicated local account with a password you do not use elsewhere.

## Give A3 its own database

Under the connection form, expand “Not got a local Neo4j instance installed?” Follow the Neo4j Installer link to install Neo4j Desktop. Create a local instance and start it. Keep the instance name, connection address, user name and password handy.

In that instance, create a new, empty database. Copy the exact name from the fixed Database name field on this page. It’s structuredoutputworkbench, all lower case, with no spaces. The instance and the database are different things. Check that the database is running inside the instance you intend to use.

Only use a database dedicated to A3. Never point it at your A2 data or another project’s graph.

## Check before you write

Back in the connection form, check the connection URI against the address in Desktop. Enter the instance name, user name and password. Select Connect and test. The browser loads the database driver at this point, so it needs access to the driver download. The connection test also reads the graph schema without changing it.

Look at the graph schema status. If the connection fails, check that the instance is running and compare the address and credentials with Desktop. If you see a consistency error or find unexpected data, stop and ask for help. Keep the database intact.

## Open the laboratory

If the status says the graph is ready, skip straight to Continue. If it needs initialisation or a migration, first confirm that this is your dedicated A3 database. Select Apply graph migrations. This step writes to the database. The Workbench creates the structures it needs. You don’t have to create them by hand.

Check graph schema lets you verify the result without writing anything. Once the connection and graph are both ready, select Continue to open the Domain Registry. An empty registry is a perfectly good result on a first visit.

To return to these guides, choose Connections in the header. To close the connection, use Disconnect.
