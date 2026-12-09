"""Server TEMPORANEO per la prova pratica della Body Map su smartphone (solo DEMO).

Uso (dalla cartella del repository, cioè quella che contiene «oasis»):
    python oasis/prove/server_prova_lan.py --ip 192.168.0.104 --minuti 60

Regole (decise per la prova del 08/12/2026, docs/TEST_PRATICO_BODY_MAP.md):
- ascolta SOLO sull'indirizzo della rete locale indicato (mai 0.0.0.0, mai indirizzi pubblici);
- serve SOLO la cartella /oasis/ (la PWA principale, config.js, staff/ e .git non sono raggiungibili);
- solo file con estensione ammessa (html, js, css, immagini, font): mai .py, .ps1, .md, .txt né file nascosti;
- niente elenco delle cartelle; rifiutati i trucchi di Windows sui nomi (punto o spazio finale, barra rovesciata, «:», «~»);
- si spegne da solo dopo i minuti indicati (predefinito 60) o con Ctrl+C;
- non si collega a nessun servizio esterno: l'app DEMO usa solo dati inventati.
"""
import argparse
import functools
import ipaddress
import os
import socket
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

RADICE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))   # cartella del repository


# Estensioni che il telefono deve poter scaricare (tutto il resto, compresi .py, .ps1, .md e .txt, è negato)
BARRA_ROVESCIATA = chr(92)
ESTENSIONI_AMMESSE = ('.html', '.js', '.css', '.png', '.woff2', '.svg', '.ico', '.jpg', '.webp')


def percorso_consentito(percorso_url):
    """True solo per file dentro /oasis/ con un'estensione ammessa (o per una cartella con index.html).

    Su Windows «file.py.» o «file.py » aprono file.py, una barra rovesciata seguita da «..» risale di cartella, «file::$DATA»
    legge lo stesso file e «NOMELU~1» è un nome corto alternativo: sono tutti rifiutati.
    """
    percorso = unquote(urlsplit(percorso_url).path)
    if any(c in percorso for c in (BARRA_ROVESCIATA, ':', '~')) or any(ord(c) < 32 for c in percorso):
        return False
    pezzi = [p for p in percorso.split('/') if p]
    if not pezzi or pezzi[0] != 'oasis':
        return False
    if any(p.startswith('.') or p.endswith(('.', ' ')) for p in pezzi):
        return False
    if percorso.endswith('/'):
        return os.path.isfile(os.path.join(RADICE, *pezzi, 'index.html'))
    return pezzi[-1].lower().endswith(ESTENSIONI_AMMESSE)


class SoloOasis(SimpleHTTPRequestHandler):
    server_version = 'OASIS-DEMO'   # non dichiara la versione di Python
    sys_version = ''
    timeout = 20                    # chiude le connessioni ferme

    def do_GET(self):
        if urlsplit(self.path).path in ('', '/'):
            self.send_response(302); self.send_header('Location', '/oasis/'); self.end_headers(); return
        if not percorso_consentito(self.path):
            self.send_error(404, 'Non disponibile'); return
        super().do_GET()

    def do_HEAD(self):
        if not percorso_consentito(self.path):
            self.send_error(404, 'Non disponibile'); return
        super().do_HEAD()

    def list_directory(self, path):   # mai l'elenco dei file di una cartella
        self.send_error(404, 'Non disponibile')
        return None

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        super().end_headers()


class ServerEsclusivo(ThreadingHTTPServer):
    """Prende la porta in modo esclusivo: su Windows un altro processo non può mettersi in ascolto sulla stessa porta."""
    allow_reuse_address = False
    daemon_threads = True

    def server_bind(self):
        if hasattr(socket, 'SO_EXCLUSIVEADDRUSE'):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def main():
    a = argparse.ArgumentParser()
    a.add_argument('--ip', required=True, help='indirizzo del PC sulla rete locale (es. 192.168.0.104)')
    a.add_argument('--porta', type=int, default=8642)
    a.add_argument('--minuti', type=int, default=60)
    x = a.parse_args()
    ip = ipaddress.ip_address(x.ip)
    if not (ip.is_private or ip.is_loopback) or ip.is_unspecified:
        sys.exit(f'Indirizzo rifiutato: {ip}. Serve un indirizzo della rete locale (es. 192.168.x.x).')
    if not 1 <= x.minuti <= 180:
        sys.exit('Durata ammessa: da 1 a 180 minuti.')
    server = ServerEsclusivo((str(ip), x.porta), functools.partial(SoloOasis, directory=RADICE))
    threading.Timer(x.minuti * 60, server.shutdown).start()
    print(f'Prova DEMO attiva su http://{ip}:{x.porta}/oasis/ per {x.minuti} minuti (Ctrl+C per fermarla prima).', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
        print('Server della prova spento.', flush=True)
        os._exit(0)   # chiude anche il timer


if __name__ == '__main__':
    main()
