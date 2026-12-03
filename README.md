# Roomies
CSC 4330 - Roomies

npm install
npm run dev

## Temi presentation account

Run these commands from the repository root.

```text
npm run demo:setup
npm run demo:dev
```

Enter `1234` when setup asks for the password, or supply it through
`ROOMIES_DEMO_PASSWORD` for a non-interactive setup. Open `/login` on the
loopback URL printed by Vite and sign in as `Temi@gmail.com`. The presentation
server verifies a salted scrypt hash. The app seeds the account and its private
expense ledger in browser storage on the first successful login after setup
or reset. The SQLite demo API is independent.
You can also use the loopback URL from `npm run dev`. If that server was
already running when you first set up Temi, restart it once.

For Expo, run `npx expo start` from this checkout and open the app using that
server's QR code. Temi uses the same setup and reset commands. Sign in again
after a reset to apply it to Expo's on-device storage.

Run `npm run demo:reset` before each rehearsal. Close any other Temi tabs,
open `/login`, and sign in again to apply the reset. Dates are relative to
that login. Use `npm run demo:reset -- happy` or
`npm run demo:reset -- stressed` to start with zero or six overdue chores.
The default starts with two.

1. Dismiss Taylor’s pizza announcement and tap through Sprig’s welcome.
   On Home, the tree starts at Sapling with 30 household points.
2. Under Chores → My Chores, complete **Take out kitchen trash**. This
   takes Temi from 10 to 20 points and unlocks the Leaf Hat. Home shows
   Growing tree at 40 points. Open **Customize Roomie**, select **Leaf hat**,
   and save.
3. Complete **Unload the dishwasher**. Sprig becomes Happy and the tree
   reaches Flourishing tree at 50 points.
4. Open Expenses → Settle up. On **You → Jenah · $15.00**, choose
   **Paid**, then **Confirm paid** to clear Temi’s groceries balance.
   Chore completions award points. Payments update the expense ledger.
5. Find **Hall pizza gathering**, **Study session**, and **Movie night**
   under Home → Coming up. In Calendar, select the event’s date and tap
   its title to see the time, location, organizer, and description.

## CSC 4402 database demo

Run from the repository root in two terminals:

```text
python database/chore_api.py
npm ci
npm run dev
```

Keep the API running in the first terminal. Run the npm commands in the second.
Open the URL printed by Vite and select Log In. All seeded demo accounts use
password `1234`.

| Area | Residents | Property manager | Resident assistant |
| --- | --- | --- | --- |
| Cypress Apartments, unit 2A | `alex@example.com`, `mia@example.com`, `sam@example.com` | `jordan@example.com` | `taylor@example.com` |
| Oak Commons, unit 3B | `riley@example.com` | `morgan@example.com` | `casey@example.com` |

1. **Chores:** Add a chore as Alex. Open Chores as Mia in a private window to
   see and complete it. Reopen the Chores tab as Alex and select Completed.
   Riley sees the chores for Oak Commons.
2. **Maintenance:** As Alex, open Profile → Maintenance and submit a description.
   As Jordan, open Requests and set it to In Progress. Use Refresh on Alex's
   Maintenance page to check the new status.
3. **RA concerns:** As Mia, open Profile → Contact My RA and submit a description.
   As Taylor, open Concerns and close it. Use Refresh on Mia's page to verify.
   The manager queue contains maintenance requests and the RA queue contains
   concerns, each scoped to the assigned staff member.

The request screens use the database's description and status fields. The API
uses seeded demo identities in a request header and is for local testing only.
The five reproducible assignment queries use the shipped SQLite database, while
the web demo uses a seeded working database.

The API creates a seeded `database/demo-local.sqlite3` on first launch.
Stop the API and remove that local demo file to reset it. The included
submission database and CLI are available separately:

```text
python database/test_chore_api.py
python database/roomies.py test
python database/roomies.py app
```
