-- Step 2.3: remember when a vehicle was added to a garage, so the garage list keeps the order
-- it was built in and removing the active vehicle can fall back to the most recently added one.
-- Existing rows get the time this migration runs.
ALTER TABLE "user_vehicles" ADD COLUMN "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
