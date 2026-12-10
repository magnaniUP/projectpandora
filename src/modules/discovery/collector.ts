import os from "node:os";
import { CiEnvironment, DiscoverySourceReliability } from "@/types/database";

export interface CollectedSoftwareItem {
  name: string;
  publisher?: string | null;
  version?: string | null;
  installedAt?: string | null;
}

export interface CollectedDevicePayload {
  hostname: string | null;
  ipAddress: string | null;
  macAddress: string | null;
  fqdn: string | null;
  manufacturer: string | null;
  model: string | null;
  serialNumber: string | null;
  deviceIdentifier: string | null;
  deviceType: string;
  environment: CiEnvironment;
  sourceReliability: DiscoverySourceReliability;
  osData: {
    name?: string | null;
    version?: string | null;
    architecture?: string | null;
    build?: string | null;
    installedAt?: string | null;
  };
  hardwareData: {
    cpu?: string | null;
    cpuCores?: number | null;
    ramGb?: number | null;
    storageGb?: number | null;
    disks?: string[];
    networkInterfaces?: Array<{ name: string; address: string; mac?: string }>;
  };
  infrastructureData: {
    location?: string | null;
    domain?: string | null;
    networkGroup?: string | null;
    virtualized?: boolean | null;
    hypervisor?: string | null;
  };
  softwareData: CollectedSoftwareItem[];
  rawPayload: Record<string, unknown>;
}

/**
 * Coleta inventário técnico real do host atual usando APIs nativas do Node.js (`node:os`).
 * Nunca inventa campos ausentes (ex.: fabricante/serial permanecem null se não expostos).
 */
export function collectLocalHostInventory(
  environment: CiEnvironment = "production"
): CollectedDevicePayload {
  const hostname = os.hostname() || null;
  const cpus = os.cpus();
  const cpuModel = cpus[0]?.model?.trim() || null;
  const cpuCores = cpus.length > 0 ? cpus.length : null;
  const totalMemBytes = os.totalmem();
  const ramGb =
    totalMemBytes > 0
      ? Math.round((totalMemBytes / (1024 * 1024 * 1024)) * 10) / 10
      : null;

  const interfaces = os.networkInterfaces();
  const activeInterfaces: Array<{ name: string; address: string; mac?: string }> = [];
  let primaryIp: string | null = null;
  let primaryMac: string | null = null;

  for (const [ifaceName, addrs] of Object.entries(interfaces)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.internal) continue;
      if (addr.family === "IPv4") {
        activeInterfaces.push({
          name: ifaceName,
          address: addr.address,
          mac: addr.mac && addr.mac !== "00:00:00:00:00:00" ? addr.mac : undefined,
        });
        if (!primaryIp) primaryIp = addr.address;
        if (!primaryMac && addr.mac && addr.mac !== "00:00:00:00:00:00") {
          primaryMac = addr.mac;
        }
      }
    }
  }

  const osPlatform = os.platform();
  const osRelease = os.release();
  const osArch = os.arch();
  const osVersion = typeof os.version === "function" ? os.version() : osRelease;

  return {
    hostname,
    ipAddress: primaryIp,
    macAddress: primaryMac,
    fqdn: hostname,
    manufacturer: null,
    model: null,
    serialNumber: null,
    deviceIdentifier: primaryMac
      ? `mac:${primaryMac}`
      : hostname
      ? `host:${hostname}`
      : null,
    deviceType: "server",
    environment,
    sourceReliability: "verified_runtime",
    osData: {
      name: osPlatform === "linux" ? "Linux" : osPlatform === "win32" ? "Windows" : osPlatform,
      version: osRelease,
      architecture: osArch,
      build: osVersion,
      installedAt: null,
    },
    hardwareData: {
      cpu: cpuModel,
      cpuCores,
      ramGb,
      storageGb: null,
      disks: [],
      networkInterfaces: activeInterfaces,
    },
    infrastructureData: {
      location: null,
      domain: null,
      networkGroup: null,
      virtualized: null,
      hypervisor: null,
    },
    softwareData: [],
    rawPayload: {
      collectedBy: "node:os",
      uptimeSeconds: os.uptime(),
      platform: osPlatform,
      release: osRelease,
      arch: osArch,
    },
  };
}

function asCleanStr(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const t = val.trim();
  return t.length > 0 ? t : null;
}

function asNum(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const n = Number(val.trim());
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function normalizeEnv(val: unknown): CiEnvironment {
  const s = typeof val === "string" ? val.trim().toLowerCase() : "";
  if (
    s === "production" ||
    s === "staging" ||
    s === "development" ||
    s === "test" ||
    s === "other"
  ) {
    return s;
  }
  return "production";
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

/**
 * Faz o parse seguro de inventário externo (JSON ou CSV) para registros normalizados.
 */
export function parseDiscoveryImportPayload(rawText: string): {
  devices: CollectedDevicePayload[];
  errors: string[];
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { devices: [], errors: ["Conteúdo de importação vazio."] };
  }

  const errors: string[] = [];
  const rawRecords: Array<Record<string, unknown>> = [];

  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item === "object") {
            rawRecords.push(item as Record<string, unknown>);
          }
        }
      } else if (
        parsed &&
        typeof parsed === "object" &&
        Array.isArray((parsed as { devices?: unknown }).devices)
      ) {
        for (const item of (parsed as { devices: unknown[] }).devices) {
          if (item && typeof item === "object") {
            rawRecords.push(item as Record<string, unknown>);
          }
        }
      } else if (parsed && typeof parsed === "object") {
        rawRecords.push(parsed as Record<string, unknown>);
      }
    } catch {
      return {
        devices: [],
        errors: ["JSON inválido. Verifique a sintaxe do payload."],
      };
    }
  } else {
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      return {
        devices: [],
        errors: ["CSV deve conter cabeçalho e ao menos uma linha de dados."],
      };
    }
    const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
    for (let i = 1; i < lines.length; i++) {
      const cols = splitCsvLine(lines[i]);
      const obj: Record<string, unknown> = {};
      headers.forEach((h, idx) => {
        obj[h] = cols[idx] ?? "";
      });
      rawRecords.push(obj);
    }
  }

  const devices: CollectedDevicePayload[] = [];
  rawRecords.forEach((rec, idx) => {
    const hostname = asCleanStr(rec.hostname ?? rec.name);
    const ipAddress = asCleanStr(rec.ip_address ?? rec.ip ?? rec.ipaddress);
    const macAddress = asCleanStr(rec.mac_address ?? rec.mac ?? rec.macaddress);
    const serialNumber = asCleanStr(rec.serial_number ?? rec.serial ?? rec.serialnumber);
    const deviceIdentifier =
      asCleanStr(rec.device_identifier ?? rec.identifier ?? rec.external_id) ??
      (serialNumber ? `sn:${serialNumber}` : macAddress ? `mac:${macAddress}` : null);

    if (!hostname && !ipAddress && !serialNumber && !deviceIdentifier) {
      errors.push(
        `Registro #${idx + 1} ignorado: informe ao menos hostname, IP, serial ou identificador.`
      );
      return;
    }

    const softwareRaw = Array.isArray(rec.software)
      ? rec.software
      : typeof rec.software === "string" && rec.software.trim()
      ? rec.software
          .split(";")
          .map((s) => ({ name: s.trim() }))
          .filter((s) => s.name)
      : [];

    const softwareData: CollectedSoftwareItem[] = softwareRaw
      .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === "object"))
      .map((s) => ({
        name: String(s.name ?? "").trim(),
        publisher: asCleanStr(s.publisher),
        version: asCleanStr(s.version),
        installedAt: asCleanStr(s.installed_at ?? s.installedAt),
      }))
      .filter((s) => s.name.length > 0);

    devices.push({
      hostname,
      ipAddress,
      macAddress,
      fqdn: asCleanStr(rec.fqdn),
      manufacturer: asCleanStr(rec.manufacturer ?? rec.fabricante),
      model: asCleanStr(rec.model ?? rec.modelo),
      serialNumber,
      deviceIdentifier,
      deviceType: asCleanStr(rec.device_type ?? rec.type) ?? "hardware",
      environment: normalizeEnv(rec.environment),
      sourceReliability: "imported_inventory",
      osData: {
        name: asCleanStr(rec.os_name ?? rec.os),
        version: asCleanStr(rec.os_version),
        architecture: asCleanStr(rec.os_arch ?? rec.architecture),
        build: asCleanStr(rec.os_build ?? rec.build),
        installedAt: asCleanStr(rec.os_installed_at),
      },
      hardwareData: {
        cpu: asCleanStr(rec.cpu),
        cpuCores: asNum(rec.cpu_cores),
        ramGb: asNum(rec.ram_gb ?? rec.ram),
        storageGb: asNum(rec.storage_gb ?? rec.storage),
        disks: [],
        networkInterfaces: ipAddress
          ? [{ name: "primary", address: ipAddress, mac: macAddress ?? undefined }]
          : [],
      },
      infrastructureData: {
        location: asCleanStr(rec.location),
        domain: asCleanStr(rec.domain),
        networkGroup: asCleanStr(rec.network_group),
        virtualized: typeof rec.virtualized === "boolean" ? rec.virtualized : null,
        hypervisor: asCleanStr(rec.hypervisor),
      },
      softwareData,
      rawPayload: rec,
    });
  });

  return { devices, errors };
}
