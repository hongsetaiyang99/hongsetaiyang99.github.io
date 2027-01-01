#!/usr/bin/env python3
"""Sol Ruber • optional local client indicator. Python 3.9+, standard library only.
Run this on your own computer. No control of the game or access to its files.
Only a nickname, random session key and check-in fields leave the computer.
"""
import argparse
import csv
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import sys
import time
import urllib.error
import urllib.request

API = 'https://sol-ruber-gallery.archedwasp6.chatgpt.site/quantum/roster'
ORIGIN = 'https://hongsetaiyang99.github.io'
GAME = {'hadesstar', 'hadesstardarknebula', 'hadesstarsteam', 'hadesstarx64'}

def game_process(s):
    name = re.split(r'[/\\]', s.strip())[-1].lower()
    name = re.sub(r'\.(?:exe|app|x86_64)$', '', name)
    return re.sub(r"['’ :._-]", '', name) in GAME

def running():
    # Query only process names. Never transmit the list or inspect process memory.
    if sys.platform == 'win32':
        out = subprocess.check_output(['tasklist','/FO','CSV','/NH'],timeout=8)
        names = [row[0] for row in csv.reader(out.decode('mbcs','replace').splitlines()) if row]
    else:
        out = subprocess.check_output(['ps','-U',str(os.getuid()),'-o','comm='], timeout=8)
        names = out.decode('utf-8','replace').splitlines()
    if not names:
        raise RuntimeError('无法读取进程 / No process list')
    return any(map(game_process,names))

def post(action, name, token):
    payload = dict(action=action, token=token)
    if action == 'join':
        payload.update(name=name, role='client', slots=0)
    request = urllib.request.Request(API, data=json.dumps(payload).encode(),
        headers={'Content-Type':'application/json','Origin':ORIGIN})
    with urllib.request.urlopen(request, timeout=10) as response:
        data=json.load(response)
        if 'rows' not in data:
            raise ValueError('Unexpected response')

def watch(name, token):
    joined = False
    absent = 0
    due = 0
    previous = None
    try:
        while True:
            try:
                live = running()
                absent = 0 if live else absent+1
                now = time.monotonic()
                if live and (not joined or now>=due):
                    post('pulse' if joined else 'join',name,token)
                    joined=True
                    due=time.monotonic()+30
                elif not live and joined and absent>=2:
                    post('leave',name,token)
                    joined=False
                if previous!=joined:
                    print(time.strftime('%H:%M:%S'), '游戏运行中 · Playing' if joined else '等待游戏启动 · Waiting for game',flush=True)
                    previous=joined
            except urllib.error.HTTPError as exc:
                if exc.code==410:
                    joined=False
                    continue
                if exc.code in (400,409):
                    print('昵称无效或已报到，请先撤回同名报到。Invalid name or duplicate check-in.')
                    return
                print('服务暂不可用，稍后重试。Retrying…',exc.code,flush=True)
                time.sleep(10)
            except (ValueError,OSError,RuntimeError,subprocess.SubprocessError) as exc:
                print('读取或网络错误，暂停上报并重试。Retrying…',type(exc).__name__,flush=True)
                time.sleep(10)
            time.sleep(5)
    except KeyboardInterrupt:
        pass
    finally:
        try:
            post('forget',name,token)
            print('已停止并撤回。Stopped and withdrawn.')
        except Exception:
            print('撤回未确认，信号将在 100 秒内过期。Signal expires in 100 seconds.')

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--test',action='store_true',help='local detection only, no network')
    args=parser.parse_args()
    if args.test:
        print('已检测到游戏 · Game found' if running() else '未检测到游戏 · Game not detected')
        return
    print('红色太阳 · 仅检测本机游戏是否在运行。不会检查登录或所在星系。')
    print('Only detects the game process, not login or Quantum Star membership.')
    print('运行期间，昵称与客户端状态将公开显示在 '+ORIGIN+'/quantum.html')
    print('Your nickname and game status will be public. Ctrl+C stops and withdraws.')
    name=input('游戏昵称 / Nickname: ').strip()
    if not name or len(name.encode('utf-16-le'))>64 or not name.isprintable():
        sys.exit('昵称无效 / Invalid nickname')
    if input('同意公开上述信息？Type YES to share: ').strip()!='YES':
        return
    # Use a local, revocable device token to resume after a network or machine restart.
    folder = Path.home()/'.sol-ruber'
    folder.mkdir(mode=0o700,exist_ok=True)
    path=folder/'checkin'
    if not path.exists():
        with os.fdopen(os.open(path,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600),'w') as f:
            f.write(secrets.token_hex(32))
    token=path.read_text().strip()
    if not re.fullmatch('[a-f0-9]{64}',token):
        sys.exit('本地报到标识无效 / Invalid device key')
    watch(name,token)

if __name__=='__main__':
    main()
