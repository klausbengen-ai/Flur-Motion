from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
code=(root/"Shelly_Flur_Pushover_15min.js").read_text(encoding="utf-8")
p=root/"index.html"
page=p.read_text(encoding="utf-8")
a=page.index("function finalisiereShellyWeb(");b=page.index("function makeScript(",a)
page=page[:a]+(root/"tools/flash-web-client.js").read_text()+page[b:]
payload=json.dumps(code,ensure_ascii=True).replace("<", "\\u003c").replace(">", "\\u003e")
pattern=r'(<script type="application/json" id="scriptTemplate">).*?(</script>)'
page,count=re.subn(pattern,lambda m:m.group(1)+payload+m.group(2),page,flags=re.S)
assert count==1,"Exactly one embedded script template required"
p.write_text(page,encoding="utf-8")
print("Embedded script template synchronized.")
