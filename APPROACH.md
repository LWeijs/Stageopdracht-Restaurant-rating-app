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





