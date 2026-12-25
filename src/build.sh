set -e
npx esbuild main.js --bundle --minify --format=iife --target=safari16 --loader:.jpg=dataurl --loader:.png=dataurl --outfile=out.js --log-level=error --define:import.meta.url='""'
python3 - <<'P'
import base64
h=open('index.src.html').read();f=base64.b64encode(open('node_modules/@fontsource/cinzel/files/cinzel-latin-600-normal.woff2','rb').read()).decode()
j=open('out.js').read().replace('</script','<\\/script')
open('../index.html','w').write(h.replace('__FONT__',f).replace('__JS__',j))
P
ls -la ../index.html
