# Ausbau-Kette Mond (15.12.2026)

Ziel: Was man baut und speichert, schaltet die nächste Stufe frei. Zuerst der Mond, danach dasselbe für den Mars.

Stufen: 1. Mondrakete (Raketen-Werkstatt) 2. Mondrelais (Satelliten-Werkstatt) 3. Mondrover (Rover) 4. Mondbasis.

- Eine Stufe zählt, wenn ihre Mission bestanden ist. Der Entwurf wird dabei gespeichert (`sims.<id>.built.<mission>`).
- Im Plan ist die nächste Stufe erst offen, wenn die vorige zählt. Die Werkstätten selbst bleiben frei zum Ausprobieren.
- Die Mondbasis rechnet aus der gespeicherten Mondrakete, wie viele Starts sie braucht.

Gewählt: eigene Missionen in den vorhandenen Werkstätten. Verworfen: vier neue Werkstätten (viermal so viel Code) und ein
Plan nur als Text (kein Zusammenhang zwischen den Entwürfen).

Zahlen: Weg zum Mond etwa 3,15 km/s zusätzlich zur Erdbahn. SLS Block 1 bringt laut NASA etwa 27 t auf den Weg zum Mond.
Annahmen des Modells: 30 % der zum Mond geschickten Masse kommen als Fracht unten an; Relais höchstens 1.200 kg.
