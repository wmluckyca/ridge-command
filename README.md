# Ridge Command 1.0

*Mine the copper. Hold the bridges. Break the Pact.*

Ridge Command is a single-player real-time strategy game you can play offline in a desktop browser. Command tanks, aircraft and ships against the Ember Pact in the **18-mission Copper Ridge campaign**, or set up a custom skirmish against the computer.

[![Chapter III gameplay. Destroyers defend a buoy, a landing craft delivers tanks to an island, and warships escort three freighters.](docs/media/chapter-iii.gif)](docs/media/ridge-command-naval-campaign.mp4?raw=1)

**[Chapter III gameplay demo with sound](docs/media/ridge-command-naval-campaign.mp4?raw=1)** · All six naval missions in 30 seconds · 720p MP4

[Play offline](#play-in-a-desktop-browser) · [Naval missions](#naval-missions-in-chapter-iii) · [Carrier controls](#fly-from-a-carrier) · [First 12 missions](#chapters-i-and-ii) · [Controls](#controls)

## Play in a desktop browser

1. On GitHub, choose **Code → Download ZIP** and extract the whole archive, or clone the repository.
2. Open the project folder and double-click **`index.html`**. Keep the `web/` folder next to it.
3. Open **Campaign**. Start with **01 Ridgeline** to learn the basics or choose **13–18 → 13 Coastal Patrol** to command a fleet. Click **Start Mission**.

The browser version includes all 18 missions, skirmishes and sound effects. **No installation, build or web server is required.** You only need `Mac/` and `build.command` to build the [optional Mac app](#optional-mac-app).

| Platform | Browsers to try | Playtest status |
| --- | --- | --- |
| Windows | Edge or Chrome | Confirmed playable |
| macOS | Safari or Chrome | Tested in WebKit |
| Linux | Firefox or Chrome | Untested |

All 18 battlefields are available immediately. Choose **01–06**, **07–12** or **13–18** above the mission list. The briefing shows your starting forces and known enemy positions. Your first order or purchase starts the clock.

<details>
<summary>See the mission selection screen</summary>

![Chapter III selected with the Island Assault map, briefing, faction selector and difficulty settings.](Ridge%20Command.jpg)

</details>

Click **Test sound** in the top right of mission selection to hear two radar pings. In battle, **M** toggles sound effects. Turning sound back on plays the same two pings. You’ll also hear deployment, commands, unit production and combat. There is no background music.

**Campaign** records your best clear on each map. Choose **Next mission** after a win to move on. **Skirmish** lets you fight for the enemy HQ on any map. In both modes, losing your own HQ ends the battle.

Cadet gives you 500 extra copper, more time between attacks and less incoming damage. Veteran sends stronger attacks more often. With **Fog of war** enabled, you need a spotter to see enemy troops. Scouts see farther than other units.

## Naval missions in Chapter III

Missions **13–18** take the campaign offshore. On Regular, the first enemy fleet sails after 27 seconds in Coastal Patrol and just 18 seconds in Final Armada. The interval between attacks drops from 34 to 23 seconds. All six maps also support skirmishes.

| 13 · Coastal Patrol | 14 · Iron Harbor |
| --- | --- |
| ![Blue destroyers holding a gold buoy as enemy ships approach from the east.](docs/media/13-coastal-patrol.jpg) | ![A bomber striking an enemy shipyard on the eastern shore.](docs/media/14-iron-harbor.jpg) |
| **Secure all three buoys.** Keep a ship inside each ring for six uncontested seconds. Send damaged ships back to your yard between fights. | **Destroy both shipyards.** Use destroyers to screen your cruisers. The cruisers can fire from beyond the coastal guns’ range. |

| 15 · Silent Depths | 16 · Island Assault |
| --- | --- |
| ![Two destroyers engaging a submarine among ice floes.](docs/media/15-silent-depths.jpg) | ![Tanks and infantry coming ashore below the island relay while ships cover the beach.](docs/media/16-island-assault.jpg) |
| **Sink three submarines.** Sweep the gold search rings with destroyers. A submarine gives away its position for four seconds when it fires. | **Capture the island relay.** Clear the beach, then press **L**, choose **Load nearby** and click the relay. Hold it with ground troops for eight seconds. |

| 17 · Blockade | 18 · Final Armada |
| --- | --- |
| ![Three northbound freighters and their escorts under attack in the shipping channel.](docs/media/17-blockade.jpg) | ![Gunships flying between the blue carrier and the marked enemy flagship.](docs/media/18-final-armada.jpg) |
| **Get two freighters through the north exit.** All three sail automatically after 30 seconds. Send destroyers ahead to find the ambush. | **Bring down the HQ shield.** Sink the marked carrier and take the island relay with ground troops. Then bombard the enemy HQ from the coast. |

### Command a fleet

Press **N** to select your combat ships and aircraft. Aircraft returning to a carrier keep their landing orders. Press **A**, then click a destination to fight along the way. **F** selects ground combat units on naval maps.

![Island Assault in progress. The Navy tab shows ship and defense costs while tanks move inland from the beach.](docs/media/navy-controls.jpg)

- **Build and repair.** Place a shipyard on the shoreline from the **Navy** tab. It trains ships and spends 5 copper to restore up to 25 HP at a time to a nearby friendly ship.
- **Protect the fleet.** Patrol boats scout ahead. Destroyers detect submarines and shoot down aircraft. Keep one near your carrier.
- **Choose your passengers.** Select up to four nearby ground combat units and click a landing craft. Click land with the loaded craft selected to send the troops ashore.
- **Guard the coast.** Coastal batteries fire on ships. Sonar stations reveal submarines, which stay hidden even with fog off. Low power shuts down batteries, sonar stations and ship repairs.

### Fly from a carrier

Try **18 Final Armada** and press **C** to focus on your carrier. It starts with two gunships and has room for six aircraft. The deck shows the aircraft aboard. Each aircraft in flight keeps its slot.

![Five aircraft on the carrier deck and one interceptor in flight. The six slots show which aircraft are ready and which one is flying.](docs/media/carrier-controls.jpg)

1. **Dock** by selecting the blue interceptor near your base and clicking the carrier. Aircraft can land while the ship is moving.
2. **Launch** sends every ready aircraft and selects them for your next order. Click an enemy or a destination. Click a single slot to launch one aircraft or select it in flight.
3. **Recall** brings the wing home. Aircraft rearm in three seconds and recover 18 HP per second while aboard. They keep their rank.
4. **Auto** launches one aircraft every 14 seconds while suitable targets are within 590 map pixels. Docking, launching manually or recalling pauses automatic launches. Switch Auto back on or order the carrier to attack an enemy to resume.

Train replacements at a helipad under **Air**. If the ship sinks, you lose the aircraft aboard. Those in flight can dock on another carrier.

## Chapters I and II

The first 12 missions focus on ground and air combat. On Regular, Ridgeline opens with three attackers and 53 seconds between waves. Storm Crown opens with five attackers and 21 seconds between waves.

### Chapter I · Missions 01–06

| Mission | Your orders |
| --- | --- |
| 01 Ridgeline | Cross the river and destroy the enemy HQ. |
| 02 Amber Flats | Deliver 2,800 copper to your refineries before the raiders overrun your base. Spending copper does not reduce progress. |
| 03 White Pass | Protect your eastern HQ for three minutes. Cover the central bridge with armor and artillery. |
| 04 Twin Signals | Take the southern relay, then skirt the marsh to reach the northern one. Hold each ring for eight uncontested seconds with ground troops. |
| 05 Cinder Basin | Send armor between the lava pools or flank them to destroy both western factories. |
| 06 Ember Delta | Use the three bridges to reach both generators. Destroy them to drop the HQ shield, then destroy the HQ. |

### Chapter II · Missions 07–12

In **Pine Landing**, press **D** or click **Deploy HQ** at the starting position. You can also move the truck before deploying. A green outline means the HQ fits. Open **Build** and place a generator, then a refinery near copper and a factory.

| Mission | Your orders |
| --- | --- |
| 07 Pine Landing | Deploy your mobile HQ, build a base and follow the coast east to destroy the enemy HQ. |
| 08 Red Quarry | Send ground forces around the flooded pit and gunships over it. Destroy both enemy refineries. |
| 09 Breakwater | Secure all three causeways across the harbor. Leave a reserve on the north shore to guard your HQ. |
| 10 Frost Line | Defend the eastern airfield for 3 minutes 30 seconds. Watch the runway for armor and intercept incoming gunships. |
| 11 Dust Run | Deliver 5,600 copper in 4:30, including 1,400 from the marked mine on the highway. |
| 12 Storm Crown | Clear the two fortified gates and secure both relays to drop the shield. Destroy the enemy HQ. |

**Dust Run.** Click the objective to find the mine inside the gold ring. Use artillery to clear the sentry, then select a harvester and click the copper. Keep one harvester earning at home and escort two more along the exposed road. Raiders chase your trucks. Each load counts toward the total when it reaches a refinery, even if you spend the copper.

**Storm Crown airstrikes.** Keep one or two ground units inside each ring and cover them from outside. Three or more capturing units can draw one airstrike per relay. The red circle on the battlefield and minimap gives you five seconds to move clear. Disabling the enemy helipad with an EMP or cutting its power prevents new launches.

## Factions and skirmishes

Choose your faction in Chapters II and III or in any skirmish. The **Ridge Guard** cuts tank and artillery training time by 20%. The **Frontier Corps** delivers 175 copper per trip. **Sky Patrol** starts with an extra interceptor and cuts aircraft training time by 20%.

In skirmishes, choose an established outpost or a mobile HQ. Choose the map’s starting funds or give both sides 3,000 or 5,000 copper before difficulty bonuses. A **Balanced** opponent follows the map’s attack plan. A **Raider** strikes earlier and targets harvesters. **Siege** sends larger waves of armor and artillery with longer breaks between attacks. On coastal maps, Raiders send fast boats and submarines while Siege favors cruisers and destroyers.

## Economy and combat

Harvesters normally deliver 140 copper per trip. Select one and click a deposit to reroute it. Buy another harvester when you need more income. Queued units reserve supplies. Build depots for extra supply. Click a locked card to locate its prerequisite. Each pair of kills earns a unit one gold stripe and 12% extra damage, up to three stripes.

Each factory trains one vehicle at a time. Barracks train infantry in parallel. Tanks take the front line, artillery outranges sentries, and rocket teams can ambush armor. Select a production building and set a rally point to send new units toward the front. An extra factory increases production speed for a large army.

Watch the lightning indicator. Low power disables sentries and air support and halves training speed. Generators add 80 power each. Select damaged structures to repair them for 5 copper per 25 HP. Selling a finished building refunds half its cost. Canceling construction refunds the full cost.

The **Air** tab contains the helipad, aircraft and radar. Gunships fly over obstacles to attack ground targets. Interceptors hunt aircraft and scout ahead. Scouts, rocket teams and sentries also shoot down aircraft. A powered radar extends sight and unlocks an EMP pulse that disables enemy vehicles, aircraft and structures for ten seconds. Infantry remain active.

## Controls

| Action | Controls |
| --- | --- |
| Select | Click a friendly unit or drag a box. Shift-click to change the group. Double-click to select that type on screen. |
| Deploy mobile HQ | D or Deploy HQ |
| Move or focus fire | Click terrain or an enemy. Secondary click also works on the minimap. |
| Fight along a route | A, then click the destination |
| Select army / return to base | F / Space. On naval maps, F selects ground combat units. |
| Select combat ships and aircraft / cycle through landing craft | N / L on naval maps |
| Select a carrier | C cycles through carriers or returns to the selected aircraft's ship |
| Assign a control group | Ctrl or Command and a number from 1 to 9 |
| Recall a group | Press its number. Press again to center the camera. |
| Stop selected units | S |
| Locate mission targets | Click the objective at the top to cycle through targets |
| Airstrike | B, then click the target area. First available after 60 seconds, with a 90-second recharge. |
| EMP | V, then click the target area. Requires powered radar. First available after 45 seconds, with a 75-second recharge. |
| Change game speed | Click the multiplier at the upper right of the battlefield to cycle through 1×, 1.5×, 2× and 0.75×. |
| Move the camera | Scroll, use the arrow keys, drag the minimap or hold Alt (Option on Mac) while dragging |
| Zoom | Pinch, + or − |
| Cycle through Units, Build, Air and Navy | Tab |
| Choose a production card | Q, W, E, R, T, Y, plus U, I, O for the last Navy row. Hold Shift to queue up to five units. |
| Manage production | Click an order to cancel and refund it. Secondary-click to pause or resume it. |
| Place a building | Click a green preview. Esc cancels placement. |
| Field manual / sound effects | ? / M |
| Pause or restart | Esc or P |
| Return to mission selection | Click the game logo or the menu button |

## Local saves

The Mac app and each browser store progress separately. If you play in a browser, reopen the same file in the same browser to find your save.

The game keeps one current battle, saved about every ten seconds and when you pause or return to mission selection. Choose **Resume** to continue it. Starting a different battle replaces the previous battle after confirmation. Wins and losses clear the battle save. Campaign completion marks are separate.

Battles saved before the terrain update keep their original routes and base positions. Start a new battle to play the redesigned map.

## Optional Mac app

The [`Mac/`](Mac/) folder contains the Swift code that runs the same browser game in a standalone macOS window using WebKit. It adds native menus, full-screen controls, an app icon and native audio playback.

To build the app on macOS 13 or later with Xcode installed, open Terminal in the project folder and run the [build script](build.command).

```sh
zsh build.command
```

Double-click **Ridge Command.app** in the project folder to play. The script signs the app ad hoc for local use. Distributing a downloadable Mac app would involve separate Developer ID signing and [notarization](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution).

## Development

The root `index.html` opens `web/index.html`. The [`web/`](web/) folder contains the entire game, including the JavaScript simulation, Canvas renderer, maps and sound effects.

The Mac app uses AVAudioPlayer and the browser uses HTML audio to play the same WAV files. Run `node tools/make-effects.cjs` to regenerate them. Run `node --test tests/*.test.cjs` with Node 18 or newer to test gameplay and sound. No npm dependencies are required.

## License and credits

The [MIT License](LICENSE) covers Ridge Command’s code, documentation and original game assets. Keep the copyright and permission notices with copies or substantial portions you redistribute.

See [Credits](CREDITS.md) for the design references, development tools and how the artwork and sound effects were made.
