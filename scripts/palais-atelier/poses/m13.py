from po import *
f=3.02
def t(*a): 
    try: return tri(*a)
    except Exception as e: return e
print('chaise haut',t([('depuis_porte',(365*f,335*f)),('depuis_lit',(655*f,361*f))]))
print('sac gym haut',)
P='pc_caisse'
for y in (.8,.82,.84,.86): print(y,pl('depuis_porte',(365*f,335*f),'y',y,1),pl('depuis_lit',(655*f,361*f),'y',y,1))
print('vaultx depuis_porte coin', [pl('depuis_porte',(262/1*1,0),'y',.3,1)])
