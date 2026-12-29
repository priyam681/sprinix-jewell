#!/usr/bin/env python3
"""Build the Theme Store submission ZIP from a copy of the theme.

Removes store-specific content (uploaded images, product and collection picks,
contact details). The files in this repository are not changed.
Usage: python3 scripts/build-theme-store-zip.py
"""
import glob, json, pathlib, re, shutil, subprocess, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
FOLDERS = ['assets', 'blocks', 'config', 'layout', 'locales', 'sections', 'snippets', 'templates']
RESOURCES = {'image_picker', 'video', 'product', 'product_list', 'collection', 'collection_list', 'blog', 'page', 'article'}
BRAND = re.compile(r'sprinix|shopify://', re.I)
CLAIMS = re.compile(r'free (insured )?shipping|complimentary|lifetime|warranty|certifi|hallmark|\bBIS\b|\d+[- ]days?\b', re.I)


def neutral(key, value):
    if value.lstrip().startswith('<'):
        return '<p>Describe your policy here.</p>'
    if key == 'question':
        return 'What should customers know before they order?'
    if re.search(r'shipping|\bdays?\b', value, re.I):
        return 'Shipping information'
    if re.search(r'warranty|lifetime|care', value, re.I):
        return 'Product care'
    return 'Our materials'


# Text that already tells the merchant what to write is left as it is.
INSTRUCTION = re.compile(r'^(<p>)?(Describe|Add|Announce|List|Share)\b|\binformation$')


CONTACT_KEYS = {'email', 'phone', 'address'}
NEUTRAL = {'eyebrow': 'Our story', 'follow_label': 'Follow us'}


def load(path):
    text = path.read_text(encoding='utf-8')
    return json.loads(re.sub(r'^\s*/\*.*?\*/', '', text, flags=re.S))


def dump(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')


def setting_types(theme):
    types = {}
    for f in list(theme.glob('sections/*.liquid')) + list(theme.glob('blocks/*.liquid')):
        m = re.search(r'{%-?\s*schema\s*-?%}(.*?){%-?\s*endschema', f.read_text(encoding='utf-8'), re.S)
        if not m:
            continue
        schema = json.loads(m.group(1))
        for s in schema.get('settings', []):
            types[(f.stem, s.get('id'))] = s['type']
        for b in schema.get('blocks', []):
            for s in b.get('settings', []):
                types[(b['type'], s.get('id'))] = s['type']
    return types


def clean(node, types):
    settings = node.get('settings', {})
    for key, value in list(settings.items()):
        kind = types.get((node.get('type'), key))
        if kind in RESOURCES or key in CONTACT_KEYS or (kind == 'url' and value):
            del settings[key]
        elif isinstance(value, str) and BRAND.search(value):
            if key in NEUTRAL:
                settings[key] = NEUTRAL[key]
            else:
                del settings[key]
        elif isinstance(value, str) and CLAIMS.search(value) and not INSTRUCTION.search(value):
            settings[key] = neutral(key, value)
        elif isinstance(value, str) and 'engraving' in value.lower():
            settings[key] = '<p>Contact us and our team will be happy to help with your question.</p>'
        elif key == 'question' and 'engrave' in str(value).lower():
            settings[key] = 'Can you help with a special request?'
    for child in node.get('blocks', {}).values():
        clean(child, types)


with tempfile.TemporaryDirectory() as tmp:
    theme = pathlib.Path(tmp)
    for folder in FOLDERS:
        shutil.copytree(ROOT / folder, theme / folder)
    # Filigree ships with one preset, so the Atelier home page stays out of the ZIP.
    (theme / 'templates' / 'index.atelier.json').unlink(missing_ok=True)
    types = setting_types(theme)
    for f in list(theme.glob('templates/**/*.json')) + list(theme.glob('sections/*.json')):
        data = load(f)
        for section in data.get('sections', {}).values():
            clean(section, types)
        dump(f, data)
    data_file = theme / 'config' / 'settings_data.json'
    data = load(data_file)
    for key, value in list(data['current'].items()):
        if isinstance(value, str) and (BRAND.search(value) or value.startswith('http') or value == '#'):
            del data['current'][key]
    name = load(theme / 'config' / 'settings_schema.json')[0]['theme_name']
    data['presets'] = {name: data['current']}
    dump(data_file, data)
    subprocess.run(['shopify', 'theme', 'package', '--path', str(theme)], check=True)
    (ROOT / 'release').mkdir(exist_ok=True)
    for z in theme.glob('*.zip'):
        shutil.move(str(z), ROOT / 'release' / z.name)
        print('Created', ROOT / 'release' / z.name)
