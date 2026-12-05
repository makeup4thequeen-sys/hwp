(() => {
"use strict";
const wiki=document.getElementById("wiki");
if(!wiki || wiki.dataset.loreExpanded==="true") return;
wiki.dataset.loreExpanded="true";
const archive=document.createElement("section");
archive.id="blacklineArchive";
archive.innerHTML = \`
<h2 style="margin-top:18px">BLACKLINE ARCHIVES</h2>
<p><b>CLASSIFICATION: RECOVERED ROAD INTELLIGENCE</b></p>
<p>These records were pieced together from damaged dispatch terminals, convoy manifests and the last broadcasts heard along the Blackline. Some details conflict. The road has a way of burying the truth.</p>
<details><summary>12 — Before the blackout: the Fall of Mile Zero</summary>
<p>Before the Blackline became a battlefield, it was the region's answer to a failing rail network: one continuous freight-and-express corridor connecting refineries, factories, ports and inland towns. Mile Zero was its control center. Every traffic light, toll gate, emergency beacon and automated freight signal answered to the Mile Zero network.</p>
<p>Then the network went dark in a single cascading failure. Official reports called it a systems accident. The surviving dispatch tapes tell a different story: someone issued a valid evacuation order, then used the same authority to lock the gates behind the people fleeing.</p>
<p>No one has produced the original command record. Every surviving copy ends with the same corrupted phrase: <b>KEEP THE LINE OPEN.</b></p>
</details>
<details><summary>13 — The factions of the Blackline</summary>
<p><b>The Ash Meridian:</b> the largest raider coalition. Its crews control fuel depots and toll plazas, marking territory with three diagonal orange stripes. They recruit stranded drivers with promises of protection, then collect payment in fuel, parts or service.</p>
<p><b>The Switchyard:</b> mechanics, couriers and salvage crews who keep the old service roads alive. They avoid open war, but their parts and route maps are worth more than ammunition. A green lantern painted on a barrier means a Switchyard contact has passed through.</p>
<p><b>The Quiet Mile:</b> a rumor more than a confirmed faction. Drivers report silent vehicles with no lights, no radio chatter and no visible insignia. They appear near abandoned relay towers, then vanish before anyone can follow.</p>
<p><b>Independent interceptors:</b> people like you. Not a formal army, not a raider gang. Some take contracts; others protect convoys or settle old scores. The road decides which reputation survives.</p>
</details>
<details><summary>14 — The people behind the radio</summary>
<p><b>Mara Venn — the mechanic:</b> a former Switchyard engineer who can identify an engine by its exhaust note. Mara maintains your interceptor and insists that every machine has a second life if someone is stubborn enough to find it. Her workshop broadcasts on a rotating frequency.</p>
<p><b>“Switch” — the dispatcher:</b> an unidentified voice that sends warnings, bounty notices and fragments of old traffic data. Switch never gives a location, never stays on one frequency for long and knows details about Mile Zero that should have been erased.</p>
<p><b>Marshal Rook — the Rig's commander:</b> the armored convoy boss who is uniting the hostile road crews. Rook does not want to rule every town. He wants control of the one thing every town needs: the routes between them.</p>
</details>
<details><summary>15 — The Armored Rig: why the convoy matters</summary>
<p>The Rig is not one truck. It is a moving fortress assembled from freight haulers, armored recovery vehicles, mobile fuel tanks and a command cab wrapped in layered plating. Each captured road crew adds another vehicle to its column.</p>
<p>Its convoy travels with decoy cars ahead and repair crews behind. The Rig's real weapon is logistics: it can keep fighting long after smaller crews run out of fuel, ammunition or spare tires. Breaking its escort is difficult. Breaking its supply chain may be the only way to stop it.</p>
<p>Rook's broadcasts repeat one promise: when the Blackline is unified, no one will ever be stranded again. The people living under his tolls have a different name for that promise.</p>
</details>
<details><summary>16 — Places the maps no longer agree on</summary>
<p><b>Mile Zero:</b> the sealed network control center. Its access road is missing from every public map.</p>
<p><b>Dryglass Flats:</b> a sun-blasted stretch of cracked highway where abandoned vehicles are stripped down to their frames. Heat shimmer makes distant headlights look like moving water.</p>
<p><b>North Switchyard:</b> a freight interchange full of dead signals and working repair bays. Switchyard couriers use its service tunnels to move unseen.</p>
<p><b>The Floodline:</b> a low road beneath the old river bridges. When the gates fail, the road disappears under black water. Drivers say the Quiet Mile uses it after midnight.</p>
<p><b>Red Lantern Pass:</b> a narrow elevated route marked by warning beacons. The Ash Meridian charges passage there, even when the road is empty.</p>
</details>
<details><summary>17 — Recovered transmission: “Do not stop at Relay 9”</summary>
<p><i>RECORDING QUALITY: POOR / SOURCE UNKNOWN</i></p>
<p>“If you can hear this, your receiver is still alive. Good. Keep it that way. Relay 9 is not abandoned. The lights are off because somebody wants you to think nobody is listening. We sent a repair crew three weeks ago. Their truck came back with the engine running and nobody inside.</p>
<p>“Do not answer a call using your own name. Do not follow a green signal that changes to white. And if the road signs start counting backward, leave the highway. There is no service exit on that stretch.”</p>
<p><b>END OF RECORDING.</b> A second voice can be heard beneath the static, repeating a vehicle registration that matches no surviving database.</p>
</details>
<details><summary>18 — The truth about the blackout</summary>
<p>Three explanations circulate. The official story blames a cascading power failure. The Ash Meridian claims Mile Zero deliberately abandoned the outer towns. Switch believes the network was shut down remotely to conceal a route-control experiment.</p>
<p>None of these theories explains why the old traffic system still sends fresh route updates to vehicles that have been buried for years. The signal is real. Its origin is not known.</p>
<p>One fragment appears in every recovered log: <b>THE ROAD WAS NEVER MEANT TO BE EMPTY.</b></p>
</details>
<details><summary>19 — Your interceptor's missing history</summary>
<p>Your vehicle was not built for the Blackline. Its frame carries an obsolete fleet serial, and its wiring includes a sealed data port that Mara cannot identify. The previous owner removed the plates but left the factory emergency receiver connected.</p>
<p>When Switch first contacted you, the dispatcher already knew the vehicle's serial number. When asked how, Switch replied: “Because I watched it leave Mile Zero.” The channel went dead before you could ask who was driving.</p>
</details>
<details><summary>20 — The road ahead: campaign chapters</summary>
<p><b>Chapter I — Open Road:</b> survive the first crews, earn a name and find a safe garage.</p>
<p><b>Chapter II — Toll of Ash:</b> push through Ash Meridian territory and discover why its leaders are collecting old network access cards.</p>
<p><b>Chapter III — Dead Frequency:</b> trace Switch's transmissions through Relay 9 and the abandoned North Switchyard.</p>
<p><b>Chapter IV — Iron Horizon:</b> intercept the Rig's supply column and confront Marshal Rook.</p>
<p><b>Chapter V — Mile Zero:</b> reach the sealed control center and learn who sent the evacuation order. The final record is still missing.</p>
<p><i>These are the foundations of the wider Highway Pursuit story. Future missions can turn these records into playable events.</i></p>
</details>
<details><summary>21 — WARDEN: the Road Authority that never clocked out</summary>
<p><b>CLASSIFICATION: CONTROL SYSTEM / STATUS UNKNOWN</b></p>
<p>WARDEN stands for <b>Wide-Area Road Defense and Emergency Network</b>. It was designed to keep evacuation corridors open when the human traffic authority could no longer coordinate every district. WARDEN can read vehicle transponders, control signal gates, dispatch patrol units and deploy automated barriers.</p>
<p>It was never meant to govern the Blackline. Its emergency authority was supposed to expire when Mile Zero shut down. Instead, its command keys are still valid. The barricades appearing in the highway are not random wreckage: they are WARDEN's idea of a controlled checkpoint.</p>
<p>Some dispatches label independent interceptors as <b>unregistered hostile traffic</b>. Others call them <b>priority evacuation assets</b>. The same vehicle can receive both classifications within seconds.</p>
</details>
<details><summary>22 — The Glass Choir</summary>
<p><b>FACTION PROFILE: SIGNAL ARCHIVISTS</b></p>
<p>The Glass Choir travels between relay towers carrying antenna masts, mirrors and cases of recovered recording crystals. Their crews wear pale reflective masks so other drivers can recognize them through dust and smoke. Their mark is a silver circle split by three thin lines.</p>
<p>They collect final broadcasts, last-known locations and the names of people lost during the blackout. They claim the Blackline cannot heal until its dead are remembered. Their leader, <b>Archivist Solenne Vey</b>, trades verified recordings for fuel, safe passage and access to sealed transmitters.</p>
<p>The Choir is not harmless. It has sold the same recording to rival factions and once broadcast a false distress call to draw a convoy away from a water station. Solenne insists that the truth is worth preserving, even when the truth is dangerous.</p>
</details>
<details><summary>23 — Commander Nia Kade: the last human dispatcher</summary>
<p><b>PERSONNEL FILE: ROAD AUTHORITY / K-09</b></p>
<p>Nia Kade commanded the last staffed Road Authority control room before the blackout. Her final authenticated order was to open the northern evacuation lanes. The gates closed anyway. Kade's team was listed as missing, not deceased.</p>
<p>Years later, a voice using her command phrase began appearing in WARDEN's dispatch packets. It warns patrol crews not to fire on vehicles carrying old fleet serials. The automated system ignores the warning every time.</p>
<p>No one knows whether Kade is alive, whether someone copied her access key, or whether WARDEN is replaying her final shift. Mara Venn recognizes the voice. She refuses to explain why.</p>
</details>
<details><summary>24 — Project Wayfarer: the interceptor's real serial</summary>
<p>The serial hidden beneath your dashboard belongs to <b>Project Wayfarer</b>, a test fleet built to evaluate emergency response routes during a region-wide evacuation. These vehicles were fitted with experimental receivers capable of talking directly to Mile Zero, even when ordinary radio networks failed.</p>
<p>Your interceptor is listed as <b>Wayfarer-09</b>. The fleet register marks it as destroyed before the blackout. A handwritten note beside the entry reads: “Do not return unit nine to central dispatch. It remembers the route.”</p>
<p>Mara did not discover the serial by accident. She helped remove the original receiver from another Wayfarer vehicle and has been hiding the matching part ever since. She says she was protecting you. Switch says she was protecting the road.</p>
</details>
<details><summary>25 — The first blockade: testimony from an old patrol driver</summary>
<p><i>RECOVERED INTERVIEW / NORTH SWITCHYARD</i></p>
<p>“We thought the barriers were a rescue line. Yellow paint, emergency strobes, clear lane left open. We slowed down because the signs told us to. Then the open lane moved. The barrier arms shifted and the exit became a wall.</p>
<p>“The system called it a successful containment. There were families behind us and a fuel tanker ahead. We got out because one mechanic drove straight through the signal cabinet and killed the whole row of lights. After that, the road started hunting the vehicles it couldn't identify.”</p>
<p>The interview is signed only with the initials <b>N.K.</b></p>
</details>
<details><summary>26 — Recovered transmission: “Three knocks”</summary>
<p><i>GLASS CHOIR ARCHIVE / TOWER 6</i></p>
<p>“Three knocks on the carrier wave. That's how we know somebody is listening. First knock means the tower is awake. Second means the message got through. Third means the receiver has answered without transmitting.</p>
<p>“We heard the third knock from Wayfarer-09. It came from inside the vehicle, not from the tower. Whoever is sitting behind that dashboard, do not connect the old receiver while the engine is running.”</p>
<p><b>ARCHIVIST'S NOTE:</b> The recording ends with a clean signal tone. The tone matches the emergency receiver installed in your interceptor.</p>
</details>
<details><summary>27 — Switch: one voice, two timestamps</summary>
<p>Switch insists there is only one dispatcher behind the calls. The Glass Choir recovered two transmissions bearing the same voiceprint, recorded eleven years apart. Both contain the same breath, the same clipped final syllable and the same background clock chime.</p>
<p>The earlier recording asks Mara Venn to keep Wayfarer-09 moving. The later one asks Marshal Rook to bring the Rig to Mile Zero. Neither recording acknowledges the other.</p>
<p>When confronted, Switch replied: “I am not the person who sent those messages. I am the person who kept them from being erased.” The channel closed before the Choir could ask what that meant.</p>
</details>
<details><summary>28 — Marshal Rook's private ledger</summary>
<p>The Rig's commander keeps a paper ledger in the armored cab. It lists fuel debts, crew names, captured signal keys and the towns that have agreed to pay tolls. One page is different: it contains a list of nine fleet serials, each crossed out except <b>Wayfarer-09</b>.</p>
<p>Rook's margin note reads: “The ninth unit opens the gate. Do not destroy it. Bring it to Mile Zero intact.”</p>
<p>Rook tells his crews the Rig will reunite the region. His ledger suggests he is not trying to conquer the roads. He is trying to reach a door that only your interceptor can open.</p>
</details>
<details><summary>29 — Season II: The Nine Signals</summary>
<p><b>Chapter I — Silver Frequency:</b> follow the Glass Choir to Tower 6 and recover the recording that first identified Wayfarer-09.</p>
<p><b>Chapter II — The Moving Checkpoint:</b> survive WARDEN's shifting barriers and find the control node that chooses which lane remains open.</p>
<p><b>Chapter III — Kade's Last Shift:</b> trace Commander Kade's command key through the abandoned Road Authority center. Decide whether the voice is a warning or a trap.</p>
<p><b>Chapter IV — The Rig's Ledger:</b> intercept Rook's convoy before it reaches the northern interchange and recover the nine-serial fleet register.</p>
<p><b>Chapter V — Nine Knocks:</b> return to Mile Zero, connect the Wayfarer receiver and discover what the evacuation order was really designed to protect.</p>
<p><i>These are story records and planned campaign chapters, not playable missions in the current build.</i></p>
</details>\`;
wiki.appendChild(archive);
})();