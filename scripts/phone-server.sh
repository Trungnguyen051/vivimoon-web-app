#!/bin/zsh
# A test site for a real iPhone on the same Wi-Fi, with working sign-in. usage: zsh scripts/phone-server.sh <worktree>
# A dev server, because the production build's sign-in cookie needs https. The forwarder: account pages read their data from 127.0.0.1.
cd ${1:?worktree} || exit 1
ip=$(ipconfig getifaddr en0)
node -e "const n=require('net');n.createServer(a=>{const b=n.connect(3453,'$ip');a.pipe(b).pipe(a);a.on('error',()=>b.destroy());b.on('error',()=>a.destroy())}).listen(3453,'127.0.0.1')" &
trap "kill $!" EXIT INT TERM
echo "http://$ip:3453/vi/products"
AUTH_COOKIE_SECRET=$(openssl rand -hex 32) API_MODE_DEFAULT=mock npx next dev -H $ip -p 3453
