// Reglas propias del proyecto: cada corrección que le hicimos a un agente se volvió una regla.
// Cada mensaje dice la causa y la salida correcta, para que el agente arregle la raíz y no el síntoma.
import path from 'node:path';

const HOOKS_PROHIBIDOS = new Set(['useEffect', 'useLayoutEffect', 'useInsertionEffect']);
const MSG_EFFECT =
  '{{nombre}} está prohibido en ui/. Datos remotos o en vivo: useResource() de services/live.ts ' +
  '(con { intervalMs } para refrescar). Estado en la URL: useSearchParam() de services/url.ts. ' +
  'Valores derivados: calcúlalos en el render.';

const noUseEffectInUi = {
  meta: { type: 'problem', messages: { prohibido: MSG_EFFECT }, schema: [] },
  create(context) {
    return {
      ImportDeclaration(node) {
        if (node.source.value !== 'react') return;
        for (const s of node.specifiers) {
          if (s.type === 'ImportSpecifier' && HOOKS_PROHIBIDOS.has(s.imported.name)) {
            context.report({ node: s, messageId: 'prohibido', data: { nombre: s.imported.name } });
          }
        }
      },
      MemberExpression(node) {
        if (node.property.type === 'Identifier' && HOOKS_PROHIBIDOS.has(node.property.name) && node.object.type === 'Identifier' && node.object.name === 'React') {
          context.report({ node, messageId: 'prohibido', data: { nombre: node.property.name } });
        }
      },
    };
  },
};

const CAPAS = [`${path.sep}src${path.sep}data`, `${path.sep}src${path.sep}server`, `${path.sep}src${path.sep}config`];
const noCapaProhibida = {
  meta: {
    type: 'problem',
    messages: {
      capa:
        'ui/ no puede importar "{{fuente}}": ui/ solo habla con services/. Si necesitas datos o una función de data/, ' +
        'exponla en services/ (por ejemplo services/lab.ts) y pídesela a la API.',
    },
    schema: [],
  },
  create(context) {
    const archivo = context.filename;
    const revisar = (node, fuente) => {
      if (typeof fuente !== 'string' || !fuente.startsWith('.')) return;
      const destino = path.resolve(path.dirname(archivo), fuente);
      if (CAPAS.some((c) => destino.includes(c + path.sep) || destino.endsWith(c) || destino.includes(c + '.'))) {
        context.report({ node, messageId: 'capa', data: { fuente } });
      }
    };
    return {
      ImportDeclaration: (n) => revisar(n, n.source.value),
      ExportNamedDeclaration: (n) => n.source && revisar(n, n.source.value),
      ExportAllDeclaration: (n) => revisar(n, n.source.value),
      ImportExpression: (n) => n.source.type === 'Literal' && revisar(n, n.source.value),
    };
  },
};

const URL_RE = /^(https?|wss?):\/\//i;
const noHardcodedUrl = {
  meta: {
    type: 'problem',
    messages: {
      url: 'URL fija en el código ("{{url}}"). Las URLs viven en src/config.ts y salen de variables de entorno (getConfig()). En el navegador usa rutas relativas /api/...',
    },
    schema: [],
  },
  create(context) {
    return {
      Literal(node) {
        if (typeof node.value === 'string' && URL_RE.test(node.value)) context.report({ node, messageId: 'url', data: { url: node.value.slice(0, 60) } });
      },
      TemplateLiteral(node) {
        const primero = node.quasis[0]?.value.cooked ?? '';
        if (URL_RE.test(primero)) context.report({ node, messageId: 'url', data: { url: primero.slice(0, 60) } });
      },
    };
  },
};

const SECRETO_RE = /(hf_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})/;
const noSecretLiteral = {
  meta: { type: 'problem', messages: { secreto: 'Parece un token o llave escrito en el código. Los secretos van en variables de entorno y se leen en src/config.ts.' }, schema: [] },
  create(context) {
    const ver = (node, texto) => typeof texto === 'string' && SECRETO_RE.test(texto) && context.report({ node, messageId: 'secreto' });
    return {
      Literal: (n) => ver(n, n.value),
      TemplateElement: (n) => ver(n, n.value.cooked),
    };
  },
};

const ENTRADAS = new Set(['body', 'params', 'query']);
const PARSERS = new Set(['parse', 'safeParse', 'parseAsync', 'safeParseAsync']);
const zodEnEntrada = {
  meta: {
    type: 'problem',
    messages: {
      entrada:
        'Entrada sin validar: {{obj}}.{{campo}} debe pasar por un esquema Zod antes de usarse, por ejemplo ' +
        'const p = MiEsquema.safeParse({{obj}}.{{campo}}); if (!p.success) return 400. Los esquemas viven en src/server/schemas.ts.',
      destructura: 'No destructures {{campo}} directo de la request: valida primero con un esquema Zod (src/server/schemas.ts).',
    },
    schema: [],
  },
  create(context) {
    const esReq = (n) => n && n.type === 'Identifier' && (n.name === 'req' || n.name === 'request');
    return {
      MemberExpression(node) {
        if (!esReq(node.object) || node.property.type !== 'Identifier' || !ENTRADAS.has(node.property.name)) return;
        const padre = node.parent;
        const validado =
          padre && padre.type === 'CallExpression' && padre.arguments[0] === node &&
          padre.callee.type === 'MemberExpression' && padre.callee.property.type === 'Identifier' && PARSERS.has(padre.callee.property.name);
        if (!validado) context.report({ node, messageId: 'entrada', data: { obj: node.object.name, campo: node.property.name } });
      },
      VariableDeclarator(node) {
        if (!esReq(node.init) || node.id.type !== 'ObjectPattern') return;
        for (const p of node.id.properties) {
          if (p.type === 'Property' && p.key.type === 'Identifier' && ENTRADAS.has(p.key.name)) context.report({ node: p, messageId: 'destructura', data: { campo: p.key.name } });
        }
      },
    };
  },
};

export default {
  meta: { name: 'eslint-plugin-lab' },
  rules: {
    'no-useeffect-in-ui': noUseEffectInUi,
    'no-capa-prohibida': noCapaProhibida,
    'no-hardcoded-url': noHardcodedUrl,
    'no-secret-literal': noSecretLiteral,
    'zod-en-entrada': zodEnEntrada,
  },
};
