// backend/src/modules/recommendation/utils/normalization.js
const SKILL_ALIASES = Object.freeze({
  // languages
  js: "javascript",
  ts: "typescript",
  "node.js": "nodejs",
  node: "nodejs",
  mlops: "mlops",
  aops: "aiops",
  dataengineering: "data engineering",
  datascientist: "data scientist",
  backenddev: "backend developer",
  frontenddev: "frontend developer",
  fulldev: "full stack developer",
  devsecops: "devsecops",
  sre: "site reliability engineering"
});
const COMPOSITE_SKILLS = Object.freeze({ mern: ["mongodb", "express", "react", "nodejs"], mean: ["mongodb", "express", "angular", "nodejs"], mevn: ["mongodb", "express", "vue", "nodejs"], lamp: ["linux", "apache", "mysql", "php"], lemp: ["linux", "nginx", "mysql", "php"], pern: ["postgresql", "express", "react", "nodejs"], jamstack: ["javascript", "apis", "markup"], t3: ["nextjs", "typescript", "tailwind", "trpc", "prisma"], django: ["python", "django", "postgresql", "redis"], rails: ["ruby", "rails", "postgresql", "redis"], larvel: ["php", "laravel", "mysql", "redis"], spring: ["java", "springboot", "postgresql", "maven"], dotnet: ["csharp", "aspnet", "mssql", "entityframework"], flutter: ["dart", "flutter", "firebase", "nodejs"], rn: ["reactnative", "expo", "firebase", "nodejs"], nextfull: ["nextjs", "typescript", "prisma", "tailwind", "nextauth"], sveltekit: ["svelte", "sveltekit", "supabase", "postgresql"], nuxt: ["vue", "nuxt", "pinia", "supabase"], astro: ["astro", "react", "tailwind", "vercel"], remix: ["remix", "react", "prisma", "postgresql"], solidstart: ["solidjs", "solidstart", "prisma", "postgresql"], qwick: ["qwik", "qwikcity", "supabase"], deno: ["deno", "fresh", "supabase"], bun: ["bun", "elysia", "react", "postgresql"], fastapi: ["python", "fastapi", "postgresql", "redis"], expressapi: ["nodejs", "express", "mongodb", "jwt"], nestjs: ["typescript", "nestjs", "typeorm", "postgresql"], micronaut: ["java", "micronaut", "postgresql"], quarkus: ["java", "quarkus", "postgresql"], gochi: ["golang", "chi", "postgresql", "redis"], fiber: ["golang", "fiber", "postgresql"], echo: ["golang", "echo", "postgresql"], gin: ["golang", "gin", "postgresql"], rustactix: ["rust", "actix", "postgresql", "sqlx"], axum: ["rust", "axum", "tokio", "postgresql"], phx: ["elixir", "phoenix", "postgresql", "ecto"], crystal: ["crystal", "lucky", "postgresql"], nim: ["nim", "jester", "postgresql"], kotlinktor: ["kotlin", "ktor", "postgresql"], scalaplay: ["scala", "playframework", "postgresql"], haskellyesod: ["haskell", "yesod", "postgresql"], ocaml: ["ocaml", "dream", "postgresql"], swiftvapor: ["swift", "vapor", "postgresql"], objc: ["objectivec", "cocoa", "sqlite"], cpprest: ["cpp", "restbed", "postgresql"], unity: ["unity", "csharp", "photon"], unreal: ["unreal", "cpp", "blueprints"], godot: ["godot", "gdscript", "csharp"], flutterweb: ["flutter", "web", "firebase"], ionic: ["ionic", "angular", "capacitor"], capacitor: ["capacitor", "react", "nodejs"], tauri: ["tauri", "rust", "svelte"], electron: ["electron", "react", "nodejs"], nwjs: ["nwjs", "react", "nodejs"], pwa: ["pwa", "react", "workbox"], serverless: ["awslambda", "apigateway", "dynamodb", "s3"], sam: ["aws", "sam", "lambda"], terraform: ["terraform", "aws", "kubernetes"], ansible: ["ansible", "aws", "docker"], puppet: ["puppet", "linux", "mysql"], chef: ["chef", "aws", "postgresql"], jenkins: ["jenkins", "docker", "kubernetes"], gitlabci: ["gitlab", "ci", "docker"], circleci: ["circleci", "kubernetes"], githubactions: ["github", "actions", "docker"], argocd: ["argocd", "kubernetes", "helm"], helm: ["helm", "kubernetes", "prometheus"], k8s: ["kubernetes", "docker", "istio"], dockercompose: ["docker", "compose", "nginx", "redis"], podman: ["podman", "quadlet", "kubernetes"], mlops: ["mlflow", "kubeflow", "tensorflow"], dvc: ["dvc", "git", "s3"], airflow: ["airflow", "python", "redis"], prefect: ["prefect", "python", "postgresql"], dagster: ["dagster", "python", "dbt"], dbt: ["dbt", "snowflake", "bigquery"], spark: ["spark", "hadoop", "scala"], flink: ["flink", "java", "kafka"], kafka: ["kafka", "zookeeper", "confluent"], pulsar: ["pulsar", "apache", "java"], rabbitmq: ["rabbitmq", "erlang", "spring"], redisstack: ["redis", "redisearch", "redisjson"], cassandra: ["cassandra", "java", "spark"], couchbase: ["couchbase", "nodejs", "java"], neo4j: ["neo4j", "cypher", "spring"], mongodbatlas: ["mongodb", "atlas", "realm"], firebase: ["firebase", "firestore", "auth"], supabase: ["supabase", "postgresql", "auth"], planetscale: ["planetscale", "mysql", "vitess"], neon: ["neon", "postgresql", "serverless"], cockroachdb: ["cockroachdb", "postgresql", "distributed"], yugabyte: ["yugabytedb", "postgresql", "distributed"], timescaledb: ["timescaledb", "postgresql", "timeseries"], influxdb: ["influxdb", "timeseries", "grafana"], prometheus: ["prometheus", "grafana", "alertmanager"], grafana: ["grafana", "prometheus", "loki"], elk: ["elasticsearch", "logstash", "kibana"], splunk: ["splunk", "monitoring"], newrelic: ["newrelic", "apm"], datadog: ["datadog", "monitoring"], sentry: ["sentry", "error", "tracking"], vercel: ["vercel", "nextjs", "edge"], netlify: ["netlify", "jamstack", "functions"], heroku: ["heroku", "postgres", "redis"], render: ["render", "web", "services"], railway: ["railway", "postgresql", "redis"], flyio: ["flyio", "docker", "postgres"], digitalocean: ["digitalocean", "appplatform", "kubernetes"], linode: ["linode", "akamai", "vps"], awsfull: ["aws", "ec2", "rds", "lambda", "s3"], azurefull: ["azure", "app", "service", "cosmosdb"], gcpfull: ["gcp", "compute", "cloudrun", "firestore"], oraclecloud: ["oracle", "cloud", "autonomous"], alibaba: ["alibaba", "ecs", "rds"], ibmcloud: ["ibm", "cloud", "watson"], salesforce: ["salesforce", "apex", "lightning"], servicenow: ["servicenow", "flow", "integration"], sap: ["sap", "hana", "abap"], oracleapex: ["oracle", "apex", "plsql"], wordpress: ["wordpress", "php", "mysql", "elementor"], shopify: ["shopify", "liquid", "nodejs"], magento: ["magento", "php", "mysql"], prestashop: ["prestashop", "php", "mysql"], drupal: ["drupal", "php", "mysql"], joomla: ["joomla", "php", "mysql"], strapi: ["strapi", "nodejs", "react", "postgresql"], sanity: ["sanity", "groq", "react"], contentful: ["contentful", "graphql", "react"], ghost: ["ghost", "nodejs", "mysql"], keystone: ["keystone", "nodejs", "react"], payload: ["payloadcms", "typescript", "mongodb"], directus: ["directus", "headless", "postgresql"], nocodb: ["nocodb", "airtable", "postgresql"], baserow: ["baserow", "airtable", "postgresql"], appsmith: ["appsmith", "lowcode", "postgresql"], tooljet: ["tooljet", "lowcode", "postgresql"], budibase: ["budibase", "lowcode", "postgresql"], n8n: ["n8n", "automation", "nodejs"], nodeRED: ["nodered", "iot", "flow"], huginn: ["huginn", "automation", "ruby"], make: ["make", "zapier", "automation"], zapier: ["zapier", "automation"], powerautomate: ["powerautomate", "microsoft"], airtable: ["airtable", "nocode"], notion: ["notion", "api", "automation"], coda: ["coda", "docs", "automation"], clickup: ["clickup", "project", "management"], monday: ["monday", "crm", "automation"], asana: ["asana", "project", "management"], jira: ["jira", "atlassian", "agile"], confluence: ["confluence", "docs"], linear: ["linear", "issue", "tracking"], height: ["height", "project", "management"], heightapp: ["height", "project"], figma: ["figma", "design", "prototyping"], adobexd: ["adobexd", "design"], sketch: ["sketch", "design", "mac"], framer: ["framer", "design", "motion"], webflow: ["webflow", "nocode", "design"], bubble: ["bubble", "nocode", "app"], adalo: ["adalo", "mobile", "nocode"], glide: ["glide", "apps", "google"], softr: ["softr", "airtable", "nocode"], stately: ["stately", "state", "machine"], xstate: ["xstate", "state", "machine"], zustand: ["zustand", "react", "state"], redux: ["redux", "react", "toolkit"], mobx: ["mobx", "react", "state"], pinia: ["pinia", "vue", "state"], ngrx: ["ngrx", "angular", "state"], akita: ["akita", "state"], jotai: ["jotai", "react", "atom"], recoil: ["recoil", "react", "state"], tanstack: ["tanstack", "query", "table"], swr: ["swr", "react", "data"], apollo: ["apollo", "graphql", "client"], urql: ["urql", "graphql"], relay: ["relay", "graphql", "facebook"], trpc: ["trpc", "typescript", "endtoend"], graphql: ["graphql", "apollo", "express"], restapi: ["rest", "express", "nodejs"], grpc: ["grpc", "protobuf", "go"], soap: ["soap", "xml", "enterprise"], openapi: ["openapi", "swagger", "codegen"], postman: ["postman", "api", "testing"], insomnia: ["insomnia", "api"], hoppscotch: ["hoppscotch", "api"], vitest: ["vitest", "testing", "vite"], jest: ["jest", "testing", "react"], cypress: ["cypress", "e2e", "testing"], playwright: ["playwright", "e2e"], selenium: ["selenium", "webdriver"], appium: ["appium", "mobile", "testing"], detox: ["detox", "reactnative", "testing"], maestro: ["maestro", "mobile", "testing"], k6: ["k6", "load", "testing"], jmeter: ["jmeter", "load", "testing"], locust: ["locust", "python", "load"], gatling: ["gatling", "scala", "load"], artillery: ["artillery", "nodejs", "load"], tailwind: ["tailwind", "css", "utility"], bootstrap: ["bootstrap", "css", "framework"], mui: ["mui", "react", "material"], chakra: ["chakra", "react", "ui"], antd: ["antd", "react", "design"], shadcn: ["shadcn", "ui", "tailwind"], daisyui: ["daisyui", "tailwind", "components"], flowbite: ["flowbite", "tailwind"], headlessui: ["headlessui", "react", "accessible"], radix: ["radix", "primitives", "ui"], framerMotion: ["framermotion", "react", "animation"], gsap: ["gsap", "animation", "js"], threejs: ["threejs", "webgl", "3d"], babylonjs: ["babylonjs", "3d", "webgl"], aframe: ["aframe", "webxr", "vr"], playcanvas: ["playcanvas", "3d", "game"], phaser: ["phaser", "html5", "game"], pixi: ["pixijs", "2d", "rendering"], konva: ["konva", "2d", "canvas"], fabric: ["fabricjs", "canvas"], p5: ["p5js", "creative", "coding"], tensorflowjs: ["tensorflowjs", "ml", "browser"], onnx: ["onnx", "ml", "runtime"], opencv: ["opencv", "computer", "vision"], dlib: ["dlib", "face", "recognition"], mediapipe: ["mediapipe", "google", "vision"], yolo: ["yolo", "object", "detection"], huggingface: ["huggingface", "transformers", "nlp"], langchain: ["langchain", "llm", "agents"], llamaIndex: ["llamaindex", "rag", "data"], crewai: ["crewai", "ai", "agents"], autogen: ["autogen", "microsoft", "agents"], openai: ["openai", "gpt", "api"], anthropic: ["anthropic", "claude", "api"], groq: ["groq", "fast", "inference"], togetherai: ["togetherai", "llm", "hosting"], replicate: ["replicate", "models", "inference"], fal: ["fal", "ai", "inference"], modal: ["modal", "gpu", "cloud"], runpod: ["runpod", "gpu", "rental"], vastai: ["vastai", "gpu", "marketplace"], lambda: ["lambdalabs", "gpu", "cloud"], coreweave: ["coreweave", "gpu", "cloud"], crusoe: ["crusoe", "gpu", "cloud"], nebius: ["nebius", "ai", "cloud"], fireworks: ["fireworks", "ai", "inference"], perplexity: ["perplexity", "search", "ai"], midjourney: ["midjourney", "image", "gen"], stablediffusion: ["stablediffusion", "image", "gen"], dalle: ["dalle", "openai", "image"], suno: ["suno", "music", "gen"], udio: ["udio", "music", "gen"], elevenlabs: ["elevenlabs", "voice", "cloning"], heygen: ["heygen", "avatar", "video"], synthesia: ["synthesia", "video", "ai"], descript: ["descript", "audio", "editing"], runway: ["runway", "video", "gen"], pika: ["pika", "video", "gen"], kling: ["kling", "video", "gen"], luma: ["luma", "dream", "machine"], genmo: ["genmo", "video", "gen"], viggle: ["viggle", "motion", "ai"], leonardo: ["leonardo", "image", "gen"], ideogram: ["ideogram", "text", "image"], flux: ["flux", "blackforest", "image"], sdxl: ["sdxl", "stability", "image"], comfyui: ["comfyui", "stable", "diffusion"], invokeai: ["invokeai", "stable", "diffusion"], automatic1111: ["automatic1111", "stable", "diffusion"], fooocus: ["fooocus", "image", "gen"] });

// ── Phase 1 addition: skill-similarity clusters ──
// Used for partial-credit matching in skillMatcher.js's computeSkillOverlap.
// Different from COMPOSITE_SKILLS above (which expands ONE acronym into
// its multiple required parts, e.g. "mern" -> 4 skills). SKILL_CLUSTERS
// instead groups skills that are functionally INTERCHANGEABLE/transferable
// — a candidate who knows one is a reasonable (not perfect) fit for a job
// asking for another in the same cluster. Keys are just labels for
// readability; only the arrays are used at runtime.
const SKILL_CLUSTERS = Object.freeze({
  "deep learning frameworks": ["tensorflow", "pytorch", "keras"],
  "relational databases": ["mysql", "postgresql", "mssql", "mariadb", "oracle"],
  "nosql document databases": ["mongodb", "couchbase", "firestore"],
  "frontend frameworks": ["react", "vue", "angular", "svelte"],
  "backend web frameworks": ["express", "django", "springboot", "aspnet", "laravel", "fastapi", "nestjs"],
  "container orchestration": ["kubernetes", "dockerswarm", "nomad"],
  "message brokers": ["kafka", "rabbitmq", "pulsar"],
  "cloud providers": ["aws", "azure", "gcp"],
  "mobile cross-platform": ["reactnative", "flutter", "ionic"],
  "ci-cd tools": ["jenkins", "githubactions", "gitlabci", "circleci"]
});

// Reverse lookup built once at module load: skill -> Set of cluster-mates
// (excluding itself). O(1) lookup per skill at match time instead of
// scanning all clusters on every call.
const skillToClusterMates = new Map();
Object.values(SKILL_CLUSTERS).forEach((clusterSkills) => {
  clusterSkills.forEach((skill) => {
    if (!skillToClusterMates.has(skill)) {
      skillToClusterMates.set(skill, new Set());
    }
    clusterSkills.forEach((mate) => {
      if (mate !== skill) {
        skillToClusterMates.get(skill).add(mate);
      }
    });
  });
});

// Returns the list of skills considered "transferable" from the given
// (already-normalized) skill. Empty array if the skill isn't in any cluster.
const getSkillClusterMates = (normalizedSkill) => {
  const mates = skillToClusterMates.get(normalizedSkill);
  return mates ? Array.from(mates) : [];
};

const normalizeText = (value) => {
  if (value === null || value === undefined) return "";
  if (typeof value !== "string" && typeof value !== "number") return "";
  return String(value)
    .replace(/[-_]/g, " ") // FIX: hyphens/underscores -> space BEFORE trimming,
    // so "react-native" and "react_native" both become "react native" and
    // hit the same alias/canonical path as the space-separated form.
    .replace(/\s+/g, " ")
    .trim();
};

const normalizeSkillToken = (rawSkill) => {
  const cleaned = normalizeText(rawSkill).toLowerCase();
  if (!cleaned) return "";

  if (SKILL_ALIASES[cleaned]) {
    return SKILL_ALIASES[cleaned];
  }

  // Try dots removed entirely (handles "nodejs" already covered above,
  // but also catches odd forms like "n.o.d.e" -> unlikely but harmless).
  const dotsStripped = cleaned.replace(/\./g, "").trim();
  if (SKILL_ALIASES[dotsStripped]) {
    return SKILL_ALIASES[dotsStripped];
  }

  // Try dots converted to spaces (handles "asp.net" -> "asp net" already
  // covered above as an explicit alias, kept as a general fallback too).
  const dotsToSpace = cleaned.replace(/[._]/g, " ").replace(/\s+/g, " ").trim();
  if (SKILL_ALIASES[dotsToSpace]) {
    return SKILL_ALIASES[dotsToSpace];
  }

  // No alias found — return the cleaned form itself as canonical.
  return cleaned;
};

// Expands a single normalized token into its composite parts if it's a
// known stack acronym (mern/mean/mevn/lamp). Returns null if not composite.
const expandCompositeSkills = (rawSkill) => {
  const cleaned = normalizeText(rawSkill).toLowerCase();
  if (COMPOSITE_SKILLS[cleaned]) {
    return [...COMPOSITE_SKILLS[cleaned]];
  }
  return null;
};

const normalizeSkillList = (skills = []) => {
  if (!Array.isArray(skills)) return [];

  const normalized = skills
    .flatMap((skill) => (Array.isArray(skill) ? skill : [skill]))
    .flatMap((skill) => {
      const token = normalizeSkillToken(skill);
      const expanded = expandCompositeSkills(token);
      // Composite skills expand into their parts AND keep the acronym
      // itself (e.g. "mern" search intent should still match "mern").
      return expanded ? [token, ...expanded] : [token];
    })
    .filter((skill) => skill && skill.length <= 60);

  return [...new Set(normalized)];
};

const toSkillSet = (skills = []) => new Set(normalizeSkillList(skills));

module.exports = {
  SKILL_ALIASES,
  COMPOSITE_SKILLS,
  SKILL_CLUSTERS,
  getSkillClusterMates,
  normalizeText,
  normalizeSkillToken,
  normalizeSkillList,
  expandCompositeSkills,
  toSkillSet
};