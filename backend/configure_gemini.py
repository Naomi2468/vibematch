import re
import sys
from getpass import getpass
from dotenv import set_key
from .mood_ai import ENV


def parse(raw):
    value = raw.strip().strip("\ufeff\u200b").strip()
    if "Configure Gemini.command" in value or value.startswith(("zsh ", "cd ", "curl ")):
        raise ValueError("复制的是启动命令。请回到 Google AI Studio，重新点击密钥旁的复制按钮。")
    if value.startswith(("http://", "https://")):
        raise ValueError("复制的是网址。请复制密钥本身。")
    value = re.sub(r"^(?:export\s+)?(?:GEMINI_API_KEY|GOOGLE_API_KEY)\s*=\s*", "", value)
    if len(value) >= 2 and (value[0], value[-1]) in [('"','"'), ("'", "'"), ("“","”"), ("‘","’"), ("`","`")]:
        value = value[1:-1].strip()
    if any(mark in value for mark in ("…", "...", "*", "•")) or len(value) < 20:
        raise ValueError("内容过短或被遮盖。请用复制按钮获取完整密钥，不要复制预览文字。")
    if value.startswith(("sk-", "ya29.")) or not re.fullmatch(r"[A-Za-z0-9_.+/=-]{20,512}",value):
        raise ValueError("包含额外字符或不是 Gemini 密钥。请只复制 Google AI Studio 的密钥，不要复制说明文字。")
    return value


def main():
    if not sys.stdin.isatty():
        raise SystemExit("请在 Mac 终端运行。")
    print("现在请切回 Google AI Studio，点击密钥旁的复制按钮，再回到这里。")
    print("密钥仅保存在本机项目的 .env 文件。输入时不显示字符。")
    while True:
        raw = getpass("按 ⌘V 粘贴密钥，再按回车（空白回车退出）：")
        if not raw.strip():
            return
        try:
            key = parse(raw)
        except ValueError as error:
            print(error, "可直接重新粘贴，不用重新运行命令。")
            continue
        set_key(str(ENV), "GEMINI_API_KEY", key)
        ENV.chmod(0o600)
        print("已保存，尚未联网验证。刷新 VibeMatch，勾选 Gemini AI 后点击 Match my vibe。")
        return


if __name__ == "__main__":
    main()
