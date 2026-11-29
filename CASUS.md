# CASUS

A personal restaurant rating API. Users can track restaurants they want to go to, they have been and what they thought of their visits.

The API must contain the following:
- a login, using hashed passwords and JWT. register is not necessary.
- **Visits**
  - The user needs to be able to see all their visits, and what they left behind
  - The user can add a visit to a restaurant they have added. They can optionally decide to leave a review as well.
    - If the RestaurantEntry is not added for that restaurant, the player cannot leave a visit.
- **Restaurants**
  - adding restaurants. The player may add a note to the restaurant and a priority. 
    - In `/diagram/datamodel.puml`, there is a Restaurant and a RestaurantEntry. If it does not exist, a Restaurant will be added when the user adds a RestaurantEntry.
  - The user needs to be able to add to a restaurant whether they want to "want to visit", "want to visit again", or "do not want to visit".
  - The user needs to be able to get all the restaurants (different end points):
    - In general (with average rating calculated (RATINGS ONLY FROM THIS USER))
    - they have marked as "want to visit", sorted on priority.
- Provide testdata in the SQLite database.
