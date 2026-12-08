/**
 * Skill icon registry. The admin panel offers these keys in a picker; unknown keys fall back to "code".
 * SSR-safe (pure components).
 */
import type { IconType } from "react-icons";
import {
  SiAndroid,
  SiAngular,
  SiBootstrap,
  SiCplusplus,
  SiCss,
  SiDart,
  SiDjango,
  SiDocker,
  SiExpo,
  SiExpress,
  SiFigma,
  SiFirebase,
  SiFlutter,
  SiGit,
  SiGithub,
  SiGo,
  SiGraphql,
  SiHtml5,
  SiJavascript,
  SiJest,
  SiKotlin,
  SiLaravel,
  SiLinux,
  SiMongodb,
  SiMysql,
  SiNestjs,
  SiNextdotjs,
  SiNodedotjs,
  SiOpenjdk,
  SiPhp,
  SiPostgresql,
  SiPostman,
  SiPrisma,
  SiPython,
  SiReact,
  SiReactrouter,
  SiRedis,
  SiRedux,
  SiSass,
  SiSqlite,
  SiSupabase,
  SiSvelte,
  SiTailwindcss,
  SiThreedotjs,
  SiTypescript,
  SiVercel,
  SiVite,
  SiVuedotjs,
  SiWordpress,
} from "react-icons/si";
import { TbApi, TbBrandReactNative } from "react-icons/tb";
import { FaCode, FaDatabase, FaServer, FaTools } from "react-icons/fa";

export interface SkillIconDef {
  label: string;
  Icon: IconType;
  /** Brand-ish color, tuned to read on dark backgrounds. */
  color: string;
}

export const SKILL_ICONS: Record<string, SkillIconDef> = {
  react: { label: "React", Icon: SiReact, color: "#61dafb" },
  reactnative: { label: "React Native", Icon: TbBrandReactNative, color: "#61dafb" },
  typescript: { label: "TypeScript", Icon: SiTypescript, color: "#3178c6" },
  javascript: { label: "JavaScript", Icon: SiJavascript, color: "#f7df1e" },
  html: { label: "HTML", Icon: SiHtml5, color: "#e34f26" },
  css: { label: "CSS", Icon: SiCss, color: "#663399" },
  tailwind: { label: "Tailwind CSS", Icon: SiTailwindcss, color: "#38bdf8" },
  sass: { label: "Sass", Icon: SiSass, color: "#cc6699" },
  bootstrap: { label: "Bootstrap", Icon: SiBootstrap, color: "#8b5cf6" },
  nextjs: { label: "Next.js", Icon: SiNextdotjs, color: "#f5f5f5" },
  vue: { label: "Vue.js", Icon: SiVuedotjs, color: "#42b883" },
  angular: { label: "Angular", Icon: SiAngular, color: "#dd0031" },
  svelte: { label: "Svelte", Icon: SiSvelte, color: "#ff3e00" },
  vite: { label: "Vite", Icon: SiVite, color: "#a78bfa" },
  redux: { label: "Redux", Icon: SiRedux, color: "#a07ae0" },
  reactrouter: { label: "React Router", Icon: SiReactrouter, color: "#f44250" },
  threejs: { label: "Three.js", Icon: SiThreedotjs, color: "#f5f5f5" },
  nodejs: { label: "Node.js", Icon: SiNodedotjs, color: "#5fa04e" },
  express: { label: "Express.js", Icon: SiExpress, color: "#e5e5e5" },
  nestjs: { label: "NestJS", Icon: SiNestjs, color: "#e0234e" },
  api: { label: "REST API", Icon: TbApi, color: "#e8b86d" },
  graphql: { label: "GraphQL", Icon: SiGraphql, color: "#e10098" },
  php: { label: "PHP", Icon: SiPhp, color: "#8892bf" },
  laravel: { label: "Laravel", Icon: SiLaravel, color: "#ff2d20" },
  python: { label: "Python", Icon: SiPython, color: "#4b8bbe" },
  django: { label: "Django", Icon: SiDjango, color: "#44b78b" },
  java: { label: "Java", Icon: SiOpenjdk, color: "#f89820" },
  kotlin: { label: "Kotlin", Icon: SiKotlin, color: "#a97bff" },
  go: { label: "Go", Icon: SiGo, color: "#00add8" },
  cpp: { label: "C++", Icon: SiCplusplus, color: "#659ad2" },
  dart: { label: "Dart", Icon: SiDart, color: "#40c4ff" },
  flutter: { label: "Flutter", Icon: SiFlutter, color: "#54c5f8" },
  android: { label: "Android", Icon: SiAndroid, color: "#3ddc84" },
  expo: { label: "Expo", Icon: SiExpo, color: "#f5f5f5" },
  postgresql: { label: "PostgreSQL", Icon: SiPostgresql, color: "#699eca" },
  mysql: { label: "MySQL", Icon: SiMysql, color: "#4f9bc4" },
  sqlite: { label: "SQLite", Icon: SiSqlite, color: "#5fb3e4" },
  mongodb: { label: "MongoDB", Icon: SiMongodb, color: "#47a248" },
  redis: { label: "Redis", Icon: SiRedis, color: "#ff4438" },
  prisma: { label: "Prisma", Icon: SiPrisma, color: "#e5e7eb" },
  supabase: { label: "Supabase", Icon: SiSupabase, color: "#3ecf8e" },
  firebase: { label: "Firebase", Icon: SiFirebase, color: "#ffca28" },
  database: { label: "Database", Icon: FaDatabase, color: "#e8b86d" },
  server: { label: "Server", Icon: FaServer, color: "#e8b86d" },
  git: { label: "Git", Icon: SiGit, color: "#f05032" },
  github: { label: "Git & GitHub", Icon: SiGithub, color: "#f5f5f5" },
  docker: { label: "Docker", Icon: SiDocker, color: "#2496ed" },
  linux: { label: "Linux", Icon: SiLinux, color: "#fcc624" },
  vercel: { label: "Vercel", Icon: SiVercel, color: "#f5f5f5" },
  postman: { label: "Postman", Icon: SiPostman, color: "#ff6c37" },
  jest: { label: "Jest", Icon: SiJest, color: "#c21325" },
  figma: { label: "Figma", Icon: SiFigma, color: "#a259ff" },
  wordpress: { label: "WordPress", Icon: SiWordpress, color: "#3d9ad1" },
  tools: { label: "Tools", Icon: FaTools, color: "#e8b86d" },
  code: { label: "Code", Icon: FaCode, color: "#e8b86d" },
};

export const SKILL_ICON_KEYS = Object.keys(SKILL_ICONS);

export function getSkillIcon(key: string): SkillIconDef {
  return SKILL_ICONS[key] ?? SKILL_ICONS.code;
}

export function SkillIcon({ icon, className, colored = true }: { icon: string; className?: string; colored?: boolean }) {
  const def = getSkillIcon(icon);
  const { Icon } = def;
  return <Icon className={className} aria-hidden="true" style={colored ? { color: def.color } : undefined} />;
}
