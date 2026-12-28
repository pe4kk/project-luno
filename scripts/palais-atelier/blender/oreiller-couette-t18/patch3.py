P='/home/user/project-luno/components/palais/chambre-lit.ts'
s=open(P).read()
def r(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:90]); s=s.replace(a,b)
r('[8, 9, 10], [35, 35, 38], 0.36, 0.9)','[8, 8, 9], [42, 42, 44], 0.36, 0.86)')
r('tissu("#34343e", {','tissu("#32353d", {')
r('tissu("#31313b", {','tissu("#30333b", {')
r('new THREE.Color(1.08, 0.86, 0.98)','new THREE.Color(1.02, 0.88, 0.8)')
open(P,'w').write(s)
