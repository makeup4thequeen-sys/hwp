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
</details>\`;
wiki.appendChild(archive);
})();