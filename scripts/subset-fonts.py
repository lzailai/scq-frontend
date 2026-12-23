#!/usr/bin/env python3
"""把官方开源字体子集化为项目自托管 woff2（仅开发期运行一次，运行期零外部请求）。

依赖：pip install fonttools brotli

用法：
  python scripts/subset-fonts.py --raw-dir ../.font-src --out-dir src/assets/fonts

--raw-dir 内需放置以下官方源字体（首次从官方开源包下载，运行期不再联网）：
  fang     ZhuqueFangsong-Regular.ttf  朱雀仿宋 v0.212  npm @fontpkg/zhuque-fangsong-technical-preview@0.212.0
  song     NotoSerifSC_400Regular.ttf  思源宋体          npm @expo-google-fonts/noto-serif-sc@0.4.4
  kai      lxgw-wenkai-regular.ttf     霞鹜文楷          npm jiki-fonts@1.0.1（上游 lxgw/LxgwWenKai）
  hei      NotoSansSC_400Regular.ttf   思源黑体          npm @expo-google-fonts/noto-sans-sc@0.4.4
  xiaowei  ZCOOLXiaoWei_400Regular.ttf 站酷小薇          npm @expo-google-fonts/zcool-xiaowei@0.4.1
  mashan   MaShanZheng_400Regular.ttf  马善政楷书        npm @expo-google-fonts/ma-shan-zheng@0.4.3
  kuaile   ZCOOLKuaiLe_400Regular.ttf  站酷快乐体        npm @expo-google-fonts/zcool-kuaile@0.4.2
  longcang LongCang_400Regular.ttf     龙藏体            npm @expo-google-fonts/long-cang@0.4.1
（也可从各字体官方 GitHub 仓库的 Release 获取同名 TTF。）

字形覆盖：诗库 / 注释 / 诗人 / 读音 / 繁简映射数据 + 页面与工具文案用字 + ASCII / 中文标点 / 拼音声调。
新增诗库或界面文案后若出现生僻字缺字，重跑本脚本即可（缺字时浏览器自动回退系统字体）。
"""
import argparse
import glob
import json
import os
import re
import string
import subprocess
import sys

FONTS = {
    'fang': 'ZhuqueFangsong-Regular.ttf',
    'song': 'NotoSerifSC_400Regular.ttf',
    'kai': 'lxgw-wenkai-regular.ttf',
    'hei': 'NotoSansSC_400Regular.ttf',
    'xiaowei': 'ZCOOLXiaoWei_400Regular.ttf',
    'mashan': 'MaShanZheng_400Regular.ttf',
    'kuaile': 'ZCOOLKuaiLe_400Regular.ttf',
    'longcang': 'LongCang_400Regular.ttf',
}

EXTRA = string.printable + '，。！？；：、“”‘’（）《》〈〉【】〔〕—…·～「」『』〖〗〇　āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüńňǹ'


def collect_charset(project_dir):
    chars = set(EXTRA)
    for path in glob.glob(os.path.join(project_dir, 'src', '**', '*'), recursive=True):
        if not os.path.isfile(path) or not path.endswith(('.vue', '.js', '.json')):
            continue
        if os.path.basename(path) == 'poems.json' or path.endswith('.json'):
            # JSON 数据：解析后取全部字符串（含导图、注释、繁简映射等）
            try:
                _walk(json.load(open(path, encoding='utf-8')), chars)
                continue
            except Exception:
                pass
        text = open(path, encoding='utf-8').read()
        text = re.sub(r'/\*.*?\*/', '', text, flags=re.S)
        text = re.sub(r'(?m)//.*$', '', text)
        text = re.sub(r'<!--.*?-->', '', text, flags=re.S)
        chars.update(text)
    return ''.join(sorted(c for c in chars if c == ' ' or ord(c) >= 0x20))


def _walk(obj, chars):
    if isinstance(obj, str):
        chars.update(obj)
    elif isinstance(obj, dict):
        for k, v in obj.items():
            _walk(k, chars)
            _walk(v, chars)
    elif isinstance(obj, list):
        for v in obj:
            _walk(v, chars)


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    ap = argparse.ArgumentParser()
    ap.add_argument('--raw-dir', required=True, help='官方源字体 TTF 所在目录')
    ap.add_argument('--out-dir', default=os.path.join(root, 'src', 'assets', 'fonts'))
    args = ap.parse_args()

    charset = collect_charset(root)
    os.makedirs(args.out_dir, exist_ok=True)
    text_file = os.path.join(args.raw_dir, '.charset.txt')
    with open(text_file, 'w', encoding='utf-8') as f:
        f.write(charset)
    print('charset: %d chars' % len(charset))

    total = 0
    for key, filename in FONTS.items():
        src = os.path.join(args.raw_dir, filename)
        if not os.path.isfile(src):
            print('skip %s: missing %s' % (key, src))
            continue
        dst = os.path.join(args.out_dir, key + '.woff2')
        cmd = [
            sys.executable, '-m', 'fontTools.subset', src,
            '--text-file=' + text_file,
            '--flavor=woff2',
            '--layout-features=*',
            '--output-file=' + dst,
        ]
        subprocess.run(cmd, check=True)
        size = os.path.getsize(dst)
        total += size
        print('%-9s %8.1f KB' % (key, size / 1024.0))
    print('total: %.2f MB' % (total / 1048576.0))


if __name__ == '__main__':
    main()
