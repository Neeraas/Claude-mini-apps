// lager en binærfil med utdelingene for frøene i en kandidatliste
const K=require('/home/claude/kabal2/spill/kabal-loser.js'),fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8').trim().split('\n').filter(Boolean).map(l=>+l.split(' ')[0]);
const out=Buffer.alloc(56*s.length);s.forEach((seed,i)=>{out.writeUInt32LE(seed,i*56);const d=K.seedDeck(seed);for(let k=0;k<52;k++)out[i*56+4+k]=d[k]});process.stdout.write(out);
