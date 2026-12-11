"""관리자 화면 서버. 내 컴퓨터에서만 열린다 (표준 라이브러리만 사용).

data/admin.json    전체 목록. 임시저장·숨긴 것까지 담으며 GitHub 에 올리지 않는다
data/content.json  홈페이지가 읽는 파일. '등록했고 보이는 것'만 담는다
"""
import base64
import binascii
import json
import os
import secrets
import shutil
import sys
import threading
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
GROUPS = {"featured", "class", "code", "lesson", "space", "contest"}
FIELDS = ["id", "group", "title", "kind", "summary", "detail", "tech", "image", "alt", "tags"]
MAX_BODY = 12 * 1024 * 1024


class BadRequest(Exception):
    """사용자에게 그대로 보여 줄 수 있는 오류."""


def read_state(root):
    path = root / "data/admin.json"
    if not path.exists():
        path = root / "data/content.json"
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path, data):
    """쓰는 도중 꺼져도 원래 파일이 남도록, 새로 쓴 뒤 바꿔치기한다."""
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(temp, path)


def check_state(state):
    if not isinstance(state, dict) or not isinstance(state.get("items"), list):
        raise BadRequest("내용의 모양이 올바르지 않습니다.")
    if state.get("design") not in (1, 2, 3):
        raise BadRequest("첫 화면 모양은 1, 2, 3 중 하나여야 합니다.")
    seen = set()
    for item in state["items"]:
        if not isinstance(item, dict) or not item.get("id") or item["id"] in seen:
            raise BadRequest("항목 번호가 비었거나 겹칩니다.")
        seen.add(item["id"])
        if item.get("group") not in GROUPS:
            raise BadRequest("분류가 올바르지 않습니다.")
        if item.get("status") == "published" and not str(item.get("title", "")).strip():
            raise BadRequest("등록하려면 제목이 필요합니다.")


def publish(root, state):
    """홈페이지에 보일 것만 content.json 에 쓰고, 그 사진만 공개 폴더에 둔다."""
    uploads = root / "images/uploads"
    public, used = [], set()
    for item in state["items"]:
        if item.get("status") != "published" or not item.get("visible", True):
            continue
        entry = {key: item.get(key, "") for key in FIELDS}
        entry["links"] = item.get("links", [])
        entry["status"], entry["visible"] = "published", True
        image = entry["image"]
        if image.startswith(("data/drafts/", "images/uploads/")):
            name = Path(image).name
            source = root / "data/drafts" / name
            uploads.mkdir(parents=True, exist_ok=True)
            if source.exists():
                shutil.copyfile(source, uploads / name)
            entry["image"] = f"images/uploads/{name}"
            used.add(name)
        public.append(entry)
    write_json(root / "data/content.json", {"design": state["design"], "items": public})
    # 숨기거나 지운 항목의 사진은 공개 폴더에서 뺀다 (원본은 data/drafts 에 남는다)
    if uploads.exists():
        for file in uploads.iterdir():
            if file.name not in used:
                drafts = root / "data/drafts"
                drafts.mkdir(parents=True, exist_ok=True)
                if not (drafts / file.name).exists():
                    shutil.copyfile(file, drafts / file.name)
                file.unlink()
    return len(public)


def save_state(root, state):
    check_state(state)
    write_json(root / "data/admin.json", state)
    return publish(root, state)


def image_kind(data):
    if data.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    raise BadRequest("JPG, PNG, WEBP 사진만 올릴 수 있습니다.")


def save_image(root, encoded):
    try:
        data = base64.b64decode(encoded, validate=True)
    except (binascii.Error, TypeError, ValueError):
        raise BadRequest("사진 파일을 읽지 못했습니다.") from None
    name = f"{secrets.token_hex(8)}.{image_kind(data)}"
    folder = root / "data/drafts"
    folder.mkdir(parents=True, exist_ok=True)
    (folder / name).write_bytes(data)
    return f"data/drafts/{name}"


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except ConnectionError:
            pass  # 사진을 받는 중에 다른 화면으로 넘어가면 생긴다. 문제가 아니다

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def local_only(self):
        """다른 웹사이트가 몰래 이 서버를 부르지 못하게 주소를 확인한다."""
        port = self.server.server_address[1]
        return self.headers.get("Host") in {f"127.0.0.1:{port}", f"localhost:{port}"}

    def reply(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if not self.local_only():
            return self.reply(403, {"error": "허용되지 않은 주소입니다."})
        if self.path.split("?")[0] == "/api/state":
            return self.reply(200, read_state(Path(self.directory)))
        return super().do_GET()

    def do_POST(self):
        # X-Admin 머리글은 다른 웹사이트에서는 붙일 수 없다
        if not self.local_only() or self.headers.get("X-Admin") != "yes":
            return self.reply(403, {"error": "허용되지 않은 요청입니다."})
        try:
            length = int(self.headers.get("Content-Length", 0))
            if length > MAX_BODY:
                raise BadRequest("파일이 너무 큽니다. 8MB 이하 사진을 써 주세요.")
            body = json.loads(self.rfile.read(length))
            root = Path(self.directory)
            if self.path == "/api/state":
                return self.reply(200, {"public": save_state(root, body)})
            if self.path == "/api/image":
                return self.reply(200, {"path": save_image(root, body.get("data"))})
            return self.reply(404, {"error": "없는 주소입니다."})
        except BadRequest as error:
            return self.reply(400, {"error": str(error)})
        except (ValueError, OSError, AttributeError):
            return self.reply(400, {"error": "저장하지 못했습니다. 다시 시도해 주세요."})


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8020
    try:
        server = ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, directory=str(ROOT)))
    except OSError:
        print(f"{port}번 문이 이미 쓰이고 있어요. 관리자 창이 이미 열려 있는지 확인해 주세요.")
        return
    url = f"http://127.0.0.1:{port}/admin.html"
    print(f"관리자 화면: {url}")
    print("이 창을 닫으면 관리자 화면도 꺼집니다.")
    if "--no-browser" not in sys.argv:
        threading.Timer(0.5, webbrowser.open, [url]).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
