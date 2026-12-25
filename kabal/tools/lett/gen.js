const K=require('/home/claude/kabal2/spill/kabal-loser.js');const n=+process.argv[2],start=+process.argv[3]||1;
const out=Buffer.alloc(56*n);for(let i=0;i<n;i++){const seed=(start+i*2654435761)>>>0;out.writeUInt32LE(seed,i*56);const d=K.seedDeck(seed);for(let k=0;k<52;k++)out[i*56+4+k]=d[k]}
process.stdout.write(out);
