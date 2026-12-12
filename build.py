t = open('template.html').read()
e = open('engine.js').read().replace("if (typeof module !== 'undefined') module.exports = BriefEngine;", "")
open('index.html', 'w').write(t.replace('/*ENGINE*/', e))
print('built index.html')
