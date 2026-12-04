"""Joue la solution de référence de chaque niveau dans Chromium headless
et vérifie que l'extraction réussit. Usage :
    python3 tests/solutions.py            (sert le dossier sur :8765)
Notation : U D L R = avancer, u d l r = se tourner, T = prendre/poser, E = utiliser.
"""
import http.server
import pathlib
import sys
import threading

from playwright.sync_api import sync_playwright

RACINE = pathlib.Path(__file__).resolve().parent.parent

SOLUTIONS = {
    1: "RRRDDTlTDDDRRRRE",
    2: "RRTlTDrTlTDDRRRRRE",
    3: "RRTLDDDDRRTLLUUUURRRDRRRE",
    4: "RDTRRDDDDTLUTRdTUUURRDRRE",
    5: "DRRRDTRRRDDDDDRE",
    6: "RRRRDTDDLdTRRRRDDDDDDE",
    7: "LDLTDDDLLLLLLLLE",
    8: "DDERDRRRRRDDRE",
    9: "RDTLDDDTURRTLDDTEUURRRRDRE",
    10: "DDERDRRRRUUEDRRRE",
    11: "DRRRRDTRDDDLLLLLERRdTRRRRDDDDDLLLLLLLERRRRRRDE",
    12: "RRdTuTRRRURRE",
}

# Ce qui NE doit PAS marcher (raccourcis à interdire), niveau -> suite d'actions
PIEGES = {
    2: "RRRRRRR",                 # foncer : le rail bloque
    5: "DRRDDDDD",                # passer par l'espace de LE NAMIB : bloqué par EST
    7: "LDDDDLLLLLLLLE",          # l'épave bloque la ligne 5
    9: "RRRRDRE",                 # glisser sans butoir : on rate la piste
    10: "DDERDRRRRRRRE",          # traverser sans replier le pont : générateur
    11: "DRRRRDTRDDDRRdTRRDDDDDDE",  # capteurs non cochés : formulaire invalide
}


def serveur():
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=str(RACINE), **k)

        def log_message(self, *a):
            pass

    s = http.server.ThreadingHTTPServer(("127.0.0.1", 8765), H)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def main():
    s = serveur()
    echecs = 0
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome")
        page = nav.new_page(viewport={"width": 1440, "height": 900})
        erreurs = []
        page.on("console", lambda m: erreurs.append(m.text) if m.type in ("error", "warning") else None)
        page.on("pageerror", lambda e: erreurs.append(str(e)))
        page.goto("http://127.0.0.1:8765/index.html?dev&direct")
        page.wait_for_function("window.PG && PG.pret")
        print("commandfor natif :", page.evaluate("PG.SUPPORTE_COMMANDFOR"))
        for n, sol in SOLUTIONS.items():
            page.evaluate(f"PG.charger({n - 1}, {{sansCarte: true}})")
            r = page.evaluate(f"PG.exec({sol!r})")
            par = page.evaluate("PG.S.par")
            ok = r["gagne"]
            echecs += not ok
            print(f"niveau {n:2d}: {'OK ' if ok else 'ÉCHEC'} coups={r['coups']:3d} par={par:3d} pos=({r['x']},{r['y']}) bot={r['bot']!r}")
            if n in PIEGES:
                page.evaluate(f"PG.charger({n - 1}, {{sansCarte: true}})")
                r = page.evaluate(f"PG.exec({PIEGES[n]!r})")
                bon = not r["gagne"]
                echecs += not bon
                print(f"   piège  : {'bloqué OK' if bon else 'RACCOURCI TROUVÉ !'} bot={r['bot']!r}")
        if erreurs:
            print("console :", *erreurs[:20], sep="\n  ")
        nav.close()
    s.shutdown()
    sys.exit(1 if echecs else 0)


if __name__ == "__main__":
    main()
