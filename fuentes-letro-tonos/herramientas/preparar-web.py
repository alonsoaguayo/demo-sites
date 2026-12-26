#!/usr/bin/env python3
"""
Prepara una copia de la web lista para publicar (GitHub Pages, Capacitor…).
Uso:  python3 herramientas/preparar-web.py CARPETA_DESTINO
- Copia todo menos las herramientas y documentos internos.
- Añade un sello de versión (?v=...) a scripts y estilos para que los
  navegadores no usen copias viejas.
- Pone la misma versión en sw.js para renovar la caché del modo sin conexión.
"""
import glob, os, re, shutil, sys, time

origen = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if len(sys.argv) < 2:
    sys.exit('Uso: python3 herramientas/preparar-web.py CARPETA_DESTINO')
destino = os.path.abspath(sys.argv[1])
version = time.strftime('%Y%m%d%H%M')

EXCLUIR = {'herramientas', 'tienda', 'app', 'node_modules', '.git'}
if os.path.exists(destino):
    shutil.rmtree(destino)
shutil.copytree(origen, destino, ignore=lambda d, nombres: [n for n in nombres if n in EXCLUIR or n.endswith('.md')])

for f in glob.glob(os.path.join(destino, '**', '*.html'), recursive=True):
    s = open(f, encoding='utf-8').read()
    s = re.sub(r'((?:src|href)="(?!https?:|data:)[^"?]+\.(?:js|css))"', lambda m: f'{m.group(1)}?v={version}"', s)
    open(f, 'w', encoding='utf-8').write(s)

sw = os.path.join(destino, 'sw.js')
s = open(sw, encoding='utf-8').read()
open(sw, 'w', encoding='utf-8').write(s.replace("const VERSION = 'dev';", f"const VERSION = '{version}';"))
print(f'Web preparada en {destino} (versión {version})')
