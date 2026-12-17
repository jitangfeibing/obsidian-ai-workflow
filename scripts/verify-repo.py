"""Check install completeness, rendered-view links, payload privacy and checksums."""
from pathlib import Path
from urllib.parse import unquote
import hashlib, json, re, struct
import yaml
ROOT=Path(__file__).resolve().parents[1]
release=json.loads((ROOT/'release.json').read_text(encoding='utf-8'))
assert release['schemaVersion']==1
destinations=set()
for item in release['files']:
    for key in ('source','destination'):
        p=Path(item[key]);assert not p.is_absolute() and '..' not in p.parts and '\\' not in item[key], item
    assert item['destination'] not in destinations,item['destination'];destinations.add(item['destination'])
    source=ROOT/item['source'];assert source.is_file() and not source.is_symlink()
    assert hashlib.sha256(source.read_bytes()).hexdigest()==item['sha256'],str(source)
assert len(release['plugins'])==2
seed=ROOT/'vault-template';views={}
assert release['version']=='1.2.0' and release['systemRoot']=='personal-system-starter'
expected = {p.relative_to(ROOT).as_posix():p.relative_to(seed).as_posix()
            for p in seed.rglob('*') if p.is_file()}
assert {c['id'] for c in release['plugins']} == {'personal-project-pages','personal-system-tools'}
for component in release['plugins']:
    folder = ROOT/'plugins'/component['id']/'plugin'
    manifest = json.loads((folder/'manifest.json').read_text(encoding='utf-8'))
    assert all(manifest[k] == component[k] for k in ('id','version','minAppVersion'))
    for p in folder.rglob('*'):
        if p.is_file():
            expected[p.relative_to(ROOT).as_posix()] = '.obsidian/plugins/' + component['id'] + '/' + p.relative_to(folder).as_posix()
assert expected == {x['source']: x['destination'] for x in release['files']}, 'Incomplete or misdirected release'
starter = seed/release['systemRoot']
assert {p.stem for p in (starter/'91_模板').glob('*.md')} == set('任务 刷题 周回顾 每日记录 生活 知识 章节学习 算法每日学习 随手收集 面试 项目 项目文档'.split())
assert {p.stem for p in (starter/'90_视图').glob('*.base')} == set('任务 刷题 回顾 学习 归档 微信提醒 收集 求职 生活 知识 算法每日学习 面试准备 项目 首页'.split())
canvas = json.loads((starter/'系统关系.canvas').read_text(encoding='utf-8'))
nodes = {n['id'] for n in canvas['nodes']}
items = canvas['nodes'] + canvas['edges']
assert nodes and len({item['id'] for item in items}) == len(items)
for node in canvas['nodes']:
    assert node['type']=='file' and node['file'] in destinations and node['file'].startswith(release['systemRoot']+'/')
for edge in canvas['edges']:
    assert {edge['fromNode'],edge['toNode']} <= nodes
demo = ROOT/'vault-example'
pages = [p for p in demo.rglob('*.md') if '91_模板' not in p.parts]
names = {p.stem for p in pages}
assert len(names)==len(pages) and '00_首页' in names
for p in pages:
    body = p.read_text(encoding='utf-8')
    if p.stem != '开始使用':
        fm = yaml.safe_load(body.split('---',2)[1])
        assert fm.get('is_example') is True and not fm.get('启用提醒'), p
    for target in re.findall(r'\[\[([^\]]+)\]\]', body):
        assert target.split('|')[0].split('#')[0] in names, (p,target)
for name in ['obsidian-personal-system','obsidian-markdown','obsidian-bases','json-canvas']:
    skill = ROOT/'skills'/name/'SKILL.md'
    info = yaml.safe_load(skill.read_text(encoding='utf-8').split('---',2)[1])
    assert info['name']==name and info['description']
print(f'PASS {len(nodes)} canvas nodes, {len(pages)-1} fictional notes and 4 skills')
for p in seed.rglob('*.base'):
    data=yaml.safe_load(p.read_text(encoding='utf-8'));assert isinstance(data['views'],list)
    assert 'file.inFolder("personal-system-starter")' in data['filters']['and'],f'Unscoped view: {p}'
    views[p.relative_to(seed).as_posix()]={v['name'] for v in data['views']}
for p in seed.rglob('*.md'):
    text=p.read_text(encoding='utf-8');m=re.match(r'^---\n([\s\S]*?)\n---',text)
    assert m,f'Frontmatter missing: {p}'
    fm=yaml.safe_load(m[1]);assert isinstance(fm,dict)
    template='91_模板' in p.parts
    if not template:assert fm.get('type') in {'dashboard','guide'},f'Personal record in starter: {p}'
    assert not re.search(r'[a-z]:[\\/]+(?:Users|Desktop)[\\/]|app\.notion\.com|tunnel_[0-9a-f]{16,}|/workspace/scratch',text,re.I),f'Private context: {p}'
    for target in re.findall(r'!?\[\[([^\]]+)\]\]',text):
        target=target.split('|')[0];path,sep,heading=target.partition('#')
        if '{{' in path or not path:continue
        if path.endswith('.base'):
            assert path in views,f'Missing Base {path} in {p}'
            if sep:assert heading in views[path],f'Missing Base view {heading} in {p}'
        else:assert (seed/path).exists() or (seed/(path+'.md')).exists(),f'Missing link {path} in {p}'
clip=json.loads((ROOT/'clipper/Obsidian-Web-Clipper.json').read_text(encoding='utf-8'))
assert clip['path']=='personal-system-starter/01_收集' and not clip.get('vault')
assert not re.search(r'tunnel_[0-9a-f]{32}|sk-[A-Za-z0-9_-]{25,}',json.dumps(clip))
checks=json.loads((ROOT/'backup/checksums.json').read_text(encoding='utf-8'))
for name,sha in checks.items():
    assert '/' not in name and '\\' not in name
    assert hashlib.sha256((ROOT/'backup'/name).read_text(encoding='utf-8-sig').replace('\r\n','\n').encode()).hexdigest()==sha
# Generic documentation links must resolve locally (images included).
for p in [ROOT/'README.md',*list((ROOT/'docs').glob('*.md'))]:
    for link in re.findall(r'\]\(([^)]+)\)',p.read_text(encoding='utf-8')):
        if '://' in link or link.startswith('#'):continue
        path=unquote(link.split('#')[0])
        assert (p.parent/path).exists(),f'Broken doc link {path} in {p}'

# Validate the published cards without requiring a browser or Pillow in CI.
showcase = ROOT/'docs/assets/showcase'
readme = (ROOT/'README.md').read_text(encoding='utf-8')
cards = sorted(showcase.glob('*.png'))
assert len(cards) == 7, 'Expected seven showcase PNGs'
for index, card in enumerate(cards, 1):
    assert card.name.startswith(f'{index:02d}-') and f'](docs/assets/showcase/{card.name})' in readme, card
    with card.open('rb') as stream:
        header = stream.read(26)
    assert header[:16] == b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR', card
    assert struct.unpack('>IIBB', header[16:]) == (2560, 1500, 8, 6), f'Expected 2x RGBA: {card}'
for path in ('README.md', 'docs/web-clipper-workflow.md', 'docs/codex-mcp-and-agents.md',
             'scripts/generate-showcase.mjs'):
    source = (ROOT/path).read_text(encoding='utf-8')
    assert not re.search(r'[a-z]:[\\/]+Users[\\/]|tunnel_[0-9a-f]{16,}|sk-[\w-]{25,}|Bearer [\w.-]{24,}',
                         source, re.I), f'Possible private data in {path}'
print('PASS 7 linked 2560x1500 RGBA showcase cards and workflow guide privacy patterns')
for p in ROOT.rglob('*.ps1'):
    assert p.read_bytes().startswith(b'\xef\xbb\xbf'),f'Windows PowerShell UTF-8 BOM missing: {p}'
print(f'PASS {len(destinations)} payload files; {len(list((seed/"personal-system-starter/91_模板").glob("*.md")))} templates; Base/document links; empty generic vault; plugin/backup hashes; Windows encodings')
