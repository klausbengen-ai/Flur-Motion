"""Build the public standalone installation ZIP; never read personal root files."""
from pathlib import Path
import hashlib, json, zipfile

ROOT = Path(__file__).resolve().parents[1]
VERSION = '1.6.6'
OUTPUT = ROOT / 'dist' / f'Flurwache_Installationspaket_v{VERSION}.zip'
FILES = {
    'Flurwache_Einrichtung.html': ROOT / 'index.html',
    'Flurwache_Einstellungen.json': ROOT / 'config/Flurwache_Beispiel.json',
    'Flurwache_Alarmkette_A4.pdf': ROOT / 'docs/Flurwache_Alarmkette_A4.pdf',
    'Shelly_Flur_Pushover_15min.js': ROOT / 'Shelly_Flur_Pushover_15min.js',
    'Einrichtungsanleitung.md': ROOT / 'docs/Einrichtung.md',
    'Skript_und_Tests.md': ROOT / 'docs/Skript_und_Tests.md',
    'LIES_MICH.txt': ROOT / 'docs/Installationspaket.txt',
}

def build():
    data = {name: path.read_bytes() for name, path in FILES.items()}
    config = json.loads(data['Flurwache_Einstellungen.json'])
    assert config['application'] == 'Flurwache' and config['version'] == 1
    for field in ['host', 'mac', 'appToken', 'ownKey', 'friendKey', 'phone']:
        assert config['settings'][field] == '', f'Personal field must be empty: {field}'
    assert config['settings']['idle'] == 120
    assert config['settings']['sirenEnabled'] is True
    assert data['Flurwache_Alarmkette_A4.pdf'].startswith(b'%PDF-')
    data['SHA256SUMS.txt'] = ''.join(
        f'{hashlib.sha256(content).hexdigest()}  {name}\n'
        for name, content in data.items()
    ).encode('utf-8')
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(OUTPUT, 'w', compression=zipfile.ZIP_DEFLATED) as z:
        for name, content in data.items():
            info = zipfile.ZipInfo(name, date_time=(2026, 12, 13, 12, 50, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, content)
    with zipfile.ZipFile(OUTPUT) as z:
        assert z.testzip() is None
        assert set(z.namelist()) == set(data)
        for name, content in data.items():
            assert z.read(name) == content
    return OUTPUT

if __name__ == '__main__':
    print(build())
