"""Abre o Edge, o Chrome ou o Chromium sem janela e executa JavaScript pelo protocolo DevTools. Só biblioteca padrão.

Serve para avaliar cada rede sorteada com o mesmo código JavaScript do aplicativo, em vez de reescrever as análises em Python."""
import base64
import functools
import http.server
import json
import os
import shutil
import socket
import struct
import subprocess
import tempfile
import threading
import time
import urllib.request

CAMINHOS = [r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"]


def achar():
    for n in ("google-chrome", "chromium", "chromium-browser", "chrome", "msedge"):
        if shutil.which(n):
            return shutil.which(n)
    for c in CAMINHOS:
        if os.path.exists(c):
            return c
    raise SystemExit("Nenhum navegador encontrado. Informe o caminho com --navegador.")


class Silencioso(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class Servidor(http.server.ThreadingHTTPServer):
    request_queue_size = 64


class Navegador:
    def __init__(self, pasta, programa=None):
        self.srv = Servidor(("127.0.0.1", 0), functools.partial(Silencioso, directory=pasta))
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.perfil = tempfile.TemporaryDirectory(prefix="prisma_validacao_", ignore_cleanup_errors=True)
        self.proc = subprocess.Popen([programa or achar(), "--headless=new", "--disable-gpu", "--no-first-run", "--remote-debugging-port=0", "--remote-allow-origins=*",
                                      f"--user-data-dir={self.perfil.name}", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        arq = os.path.join(self.perfil.name, "DevToolsActivePort")
        for _ in range(300):
            if os.path.exists(arq) and len(open(arq).read().split()) > 1:
                break
            time.sleep(.1)
        porta = open(arq).read().split()[0]
        alvo = next(p for p in json.load(urllib.request.urlopen(f"http://127.0.0.1:{porta}/json")) if p["type"] == "page")
        self.s = socket.create_connection(("127.0.0.1", int(porta)))
        self.s.settimeout(120)
        chave = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall((f"GET {alvo['webSocketDebuggerUrl'].split(porta, 1)[1]} HTTP/1.1\r\nHost: 127.0.0.1:{porta}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                        f"Sec-WebSocket-Key: {chave}\r\nSec-WebSocket-Version: 13\r\n\r\n").encode())
        self.buf = b""
        while b"\r\n\r\n" not in self.buf:
            self.buf += self.s.recv(4096)
        self.buf, self.n = self.buf.split(b"\r\n\r\n", 1)[1], 0
        self.cmd("Page.enable")
        self.cmd("Page.navigate", url=f"http://127.0.0.1:{self.srv.server_port}/")
        for _ in range(300):
            try:
                if self.js("return !!(window.PRISMA && PRISMA.relatorio)"):
                    return
            except RuntimeError:
                pass
            time.sleep(.1)
        raise RuntimeError("o aplicativo não carregou")

    def _ler(self, n):
        while len(self.buf) < n:
            self.buf += self.s.recv(1 << 20)
        r, self.buf = self.buf[:n], self.buf[n:]
        return r

    def _mensagem(self):
        t = b""
        while True:
            a, b = self._ler(2)
            n = b & 127
            n = struct.unpack(">H", self._ler(2))[0] if n == 126 else struct.unpack(">Q", self._ler(8))[0] if n == 127 else n
            d = self._ler(n)
            if a & 15 in (0, 1, 2):
                t += d
                if a & 128:
                    return json.loads(t)

    def cmd(self, metodo, **par):
        self.n += 1
        d, m = json.dumps({"id": self.n, "method": metodo, "params": par}).encode(), os.urandom(4)
        n = len(d)
        cab = struct.pack(">BB", 129, 128 | (n if n < 126 else 126 if n < 65536 else 127)) + (b"" if n < 126 else struct.pack(">H", n) if n < 65536 else struct.pack(">Q", n))
        mascara = (m * (n // 4 + 1))[:n]
        self.s.sendall(cab + m + (int.from_bytes(d, "big") ^ int.from_bytes(mascara, "big")).to_bytes(n, "big"))
        while True:
            r = self._mensagem()
            if r.get("id") == self.n:
                if "error" in r:
                    raise RuntimeError(r["error"])
                return r["result"]

    def js(self, codigo):
        r = self.cmd("Runtime.evaluate", expression="(async()=>{" + codigo + "})()", awaitPromise=True, returnByValue=True)
        if "exceptionDetails" in r:
            raise RuntimeError(r["exceptionDetails"].get("exception", {}).get("description"))
        return r["result"].get("value")

    def fechar(self):
        try:
            self.cmd("Browser.close")
            self.proc.wait(10)
        except Exception:  # noqa: BLE001
            self.proc.kill()
        self.srv.shutdown()
        self.perfil.cleanup()
