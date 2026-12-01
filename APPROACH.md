# Approach
In this project, I will only have about 4 hours.
With that in mind, I will quickly describe the approach I will use in this project.


## Datamodel
First off, I will look through the requirements and check what data will need to be saved, and the relations between the entities. 

I have decided to make the following optional tasks:
- Auth
- Prios
- Notities per bezoek
- Zoeken, Filteren en Sorteren op status of rating
- Tests
- setup for stats by dating everything; this is not really implemented

This is what I have cooked up:

![datamodel.svg](img/datamodel.svg)

See `diagram/datamodel.puml` for the puml, if outdated


I have chosen to add Restaurants separately, as this will allow for an easier implementation of a 'social media' aspect. Right now it seems the app is only used personally, but I can easily see this being extended to being a kind of tripadvisor for restaurants. Adding this will allow for an autocomplete function and will allow for way easier statistics.

Also in the restaurant, we keep a city and a name. These two have to be unique, as there are oftentimes restaurant with the same name, but different quality in different cities.

A restaurant entry is a restaurant on a user's personal list. Here a user can add some info abt a restaurant (the note), while also adding a prio how much they wanna go there.

A visit is an entry for one visit. The user may also leave a review on one visit, does not need to. A user does need to have a Restaurant entry before they can add a visit.

(this took about 30 min)

## Approach to programming
Since I only have about 3 hours left, we will be using a lot of gen-ai, namely Claude.

I decided to take a different approach that I usually use. I have recently seen a video of someone saying TDD is the best way to use AI in programming. I will try this.

I will add my instructions doc for claude code to the repo under `INSTRUCTIONS.md` for transparency. 

After about 1.5 hour, I have made the Authentication. I am not familiar with Nest.js, so this was a lot of learning for me. I do understand what I have now.

After the auth, I let Claude make the restaurants and then the visits, both test first. For each feature the tests were written first, then the code, until everything was green. Every endpoint has a component test inside the feature folder and an e2e test in `/test`, which runs the whole app against a fresh SQLite file. `npm run test:all` runs both.

At this point I had spent 3 hours.

Last, I also had Claude add testdata with a seed script, updated the README with how to run everything, and improved the swagger docs so the rules of the API are actually visible there.

To try the API by hand I use Bruno instead of curl. The collection in `restaurant-rating-bruno-requests` has a simple, hardcoded request for every endpoint. The real testing is done by the Vitest tests.

## Architectural decisions
Some decisions I made along the way, and why.

### No refresh tokens
Refresh tokens need to be stored somewhere, which means another table and more code. For this project the user just logs in again when the token expires (after 1 hour).

### The seed resets the database
`npm run seed` throws away the database and fills it again. At first it only added missing data, but then changing a demo user did nothing, which was confusing. Now you always know what is in the database. The data goes in through the actual services, so it follows the same rules as the API.

### The user is always part of the query
Every query filters on the logged in user. If you ask for an entry or visit of someone else; it is just not found, and you get a 404 instead of a 403. This way you also cannot find out which ids exist.

### Visits belong to the entry, not the restaurant
A visit points to a RestaurantEntry. This makes the rule "you need the restaurant on your list before you can add a visit" part of the datamodel itself. The user NEEDS to make a restaurant_entry, before they can add a visit. This is because I think frontend would appreciate this reasons.

### Ids in the routes are entry ids
`/restaurants/:id` uses the id of your entry, not of the shared restaurant. The entry is what is yours, and it is what the visits point to. The swagger docs mention this, since a response also contains a `restaurant.id`.

### Priority 1 to 5, higher is more important
The casus does not say what way the priority goes. I chose 5 as the highest.

### The restaurant is shared
Restaurants are separate for a future social aspect. I expect the next step for an app like this to become a kinda social media for rating restaurants. The downside is that a user cannot change the name or cuisine of a restaurant, since other users use it too. Whoever adds it first decides the cuisine. Names are also compared exactly, so "Pizza Roma" and "pizza roma" are two restaurants. I accepted this for now.

## What is not done
- Zoeken, Filteren en Sorteren op status of rating. There is only the sorting on priority for the want to visit list.
- Stats. Everything has dates, so this can be built later.
- Deleting/editing restaurants or visits.
