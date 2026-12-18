"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, ShieldCheck, X } from "lucide-react";
import { CONNECTOR_TYPE_META } from "@/modules/discovery/constants";
import { saveDiscoveryCredentialAction } from "@/modules/discovery/actions";
import type {
  DiscoveryCredentialSummary,
  InfraConnectorType,
} from "@/modules/discovery/credential-types";
import { Button } from "@/components/ui/button";

export function ConnectorCredentialModal({
  open,
  connectorType,
  editing,
  onClose,
  onSaved,
}: {
  open: boolean;
  connectorType: InfraConnectorType | null;
  editing?: DiscoveryCredentialSummary | null;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const pub = editing?.configPublic ?? {};
  const [name, setName] = useState(
    editing?.name ??
      (connectorType ? `Credencial ${CONNECTOR_TYPE_META[connectorType].label}` : "")
  );
  const [description, setDescription] = useState(editing?.description ?? "");

  // Campos públicos
  const [snmpVersion, setSnmpVersion] = useState(String(pub.version ?? "v2c"));
  const [port, setPort] = useState(
    String(
      pub.port ??
        (connectorType === "snmp"
          ? 161
          : connectorType === "ssh"
          ? 22
          : connectorType === "winrm"
          ? 5985
          : "")
    )
  );
  const [username, setUsername] = useState(String(pub.username ?? ""));
  const [domain, setDomain] = useState(String(pub.domain ?? ""));
  const [namespace, setNamespace] = useState(String(pub.namespace ?? "root/cimv2"));
  const [useHttps, setUseHttps] = useState(Boolean(pub.useHttps ?? false));
  const [verifySsl, setVerifySsl] = useState(Boolean(pub.verifySsl ?? true));

  const [snmpAuthProto, setSnmpAuthProto] = useState(String(pub.authProtocol ?? "SHA"));
  const [snmpPrivProto, setSnmpPrivProto] = useState(String(pub.privProtocol ?? "AES"));

  const [virtProvider, setVirtProvider] = useState(String(pub.provider ?? "proxmox"));
  const [cloudProvider, setCloudProvider] = useState(String(pub.provider ?? "aws"));
  const [endpointUrl, setEndpointUrl] = useState(String(pub.endpointUrl ?? ""));
  const [region, setRegion] = useState(String(pub.region ?? "us-east-1"));
  const [tenantId, setTenantId] = useState(String(pub.tenantId ?? ""));
  const [subscriptionId, setSubscriptionId] = useState(String(pub.subscriptionId ?? ""));
  const [projectId, setProjectId] = useState(String(pub.projectId ?? ""));
  const [accessKeyId, setAccessKeyId] = useState(String(pub.accessKeyId ?? ""));
  const [authType, setAuthType] = useState(String(pub.authType ?? "bearer"));
  const [headerName, setHeaderName] = useState(String(pub.headerName ?? "X-API-Key"));

  // Segredos (nunca pré-carregados do servidor; preenchidos apenas ao criar ou rotacionar)
  const [secretMain, setSecretMain] = useState("");
  const [secretSecondary, setSecretSecondary] = useState("");
  const [privateKey, setPrivateKey] = useState("");

  if (!open || !connectorType) return null;

  const meta = CONNECTOR_TYPE_META[connectorType];

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!connectorType) return;
    setError(null);

    const configPublic: Record<string, unknown> = {};
    const secrets: Record<string, unknown> = {};

    if (connectorType === "snmp") {
      configPublic.version = snmpVersion;
      configPublic.port = Number(port) || 161;
      if (snmpVersion === "v2c") {
        if (secretMain) secrets.community = secretMain;
      } else {
        configPublic.username = username.trim();
        configPublic.authProtocol = snmpAuthProto;
        configPublic.privProtocol = snmpPrivProto;
        if (secretMain) secrets.authPassword = secretMain;
        if (secretSecondary) secrets.privPassword = secretSecondary;
      }
    } else if (connectorType === "ssh") {
      configPublic.port = Number(port) || 22;
      configPublic.username = username.trim();
      if (secretMain) secrets.password = secretMain;
      if (privateKey) secrets.privateKey = privateKey;
    } else if (connectorType === "wmi") {
      configPublic.username = username.trim();
      configPublic.domain = domain.trim();
      configPublic.namespace = namespace.trim() || "root/cimv2";
      if (secretMain) secrets.password = secretMain;
    } else if (connectorType === "winrm") {
      configPublic.port = Number(port) || (useHttps ? 5986 : 5985);
      configPublic.username = username.trim();
      configPublic.domain = domain.trim();
      configPublic.useHttps = useHttps;
      configPublic.verifySsl = verifySsl;
      if (secretMain) secrets.password = secretMain;
    } else if (connectorType === "virtualization_api") {
      configPublic.provider = virtProvider;
      configPublic.endpointUrl = endpointUrl.trim();
      configPublic.username = username.trim();
      configPublic.verifySsl = verifySsl;
      if (secretMain) secrets.passwordOrToken = secretMain;
    } else if (connectorType === "cloud_api") {
      configPublic.provider = cloudProvider;
      configPublic.region = region.trim();
      configPublic.accessKeyId = accessKeyId.trim();
      if (cloudProvider === "azure") {
        configPublic.tenantId = tenantId.trim();
        configPublic.subscriptionId = subscriptionId.trim();
      } else if (cloudProvider === "gcp") {
        configPublic.projectId = projectId.trim();
      }
      if (secretMain) secrets.secretKeyOrToken = secretMain;
    } else if (connectorType === "external_inventory_api") {
      configPublic.endpointUrl = endpointUrl.trim();
      configPublic.authType = authType;
      configPublic.headerName = headerName.trim() || "X-API-Key";
      configPublic.username = username.trim();
      configPublic.verifySsl = verifySsl;
      if (secretMain) secrets.tokenOrPassword = secretMain;
    }

    startTransition(async () => {
      const res = await saveDiscoveryCredentialAction({
        id: editing?.id ?? null,
        connectorType,
        name,
        description,
        configPublic,
        secrets,
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }

      onSaved(`Credencial de ${meta.label} salva com criptografia AES-256-GCM no cofre.`);
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#1976D2]" />
            <h3 className="text-base font-bold text-[#263445]">
              Cofre de Credenciais — {meta.label}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#7A8CA0] hover:bg-[#F5F9FF] hover:text-[#263445]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div className="rounded-xl border border-[#DCE6F2] bg-[#F5F9FF] p-3 text-xs text-[#607286] flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Os segredos são criptografados com AES-256-GCM no servidor e enviados apenas via HTTPS ao Agente Coletor autenticado durante a execução da varredura.
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#607286]">Nome da credencial *</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Produção Core"
                className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#607286]">Descrição</span>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Uso ou segmento de rede"
                className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3]"
              />
            </label>
          </div>

          {connectorType === "snmp" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">Versão SNMP</span>
                  <select
                    value={snmpVersion}
                    onChange={(e) => setSnmpVersion(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAF2] bg-white px-3 py-2 text-sm text-[#263445]"
                  >
                    <option value="v2c">SNMP v2c</option>
                    <option value="v3">SNMP v3 (authPriv)</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">Porta UDP</span>
                  <input
                    type="number"
                    value={port}
                    onChange={(e) => setPort(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                  />
                </label>
              </div>
              {snmpVersion === "v2c" ? (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">
                    Community String {editing ? "(deixe vazio para manter)" : "*"}
                  </span>
                  <input
                    type="password"
                    required={!editing}
                    value={secretMain}
                    onChange={(e) => setSecretMain(e.target.value)}
                    placeholder="Ex.: public ou community privada"
                    className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                  />
                </label>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block space-y-1 sm:col-span-2">
                    <span className="text-xs font-semibold text-[#607286]">Usuário SNMPv3 *</span>
                    <input
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#607286]">Protocolo Auth</span>
                    <select
                      value={snmpAuthProto}
                      onChange={(e) => setSnmpAuthProto(e.target.value)}
                      className="w-full rounded-xl border border-[#E3EAF2] bg-white px-3 py-2 text-sm text-[#263445]"
                    >
                      <option value="SHA">SHA</option>
                      <option value="MD5">MD5</option>
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#607286]">Senha Auth</span>
                    <input
                      type="password"
                      value={secretMain}
                      onChange={(e) => setSecretMain(e.target.value)}
                      className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#607286]">Protocolo Priv</span>
                    <select
                      value={snmpPrivProto}
                      onChange={(e) => setSnmpPrivProto(e.target.value)}
                      className="w-full rounded-xl border border-[#E3EAF2] bg-white px-3 py-2 text-sm text-[#263445]"
                    >
                      <option value="AES">AES</option>
                      <option value="DES">DES</option>
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#607286]">Senha Priv</span>
                    <input
                      type="password"
                      value={secretSecondary}
                      onChange={(e) => setSecretSecondary(e.target.value)}
                      className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          {connectorType === "ssh" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">Usuário SSH *</span>
                  <input
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ex.: ecmdb-ro"
                    className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">Porta</span>
                  <input
                    type="number"
                    value={port}
                    onChange={(e) => setPort(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#607286]">Senha SSH (opcional se usar chave)</span>
                <input
                  type="password"
                  value={secretMain}
                  onChange={(e) => setSecretMain(e.target.value)}
                  className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#607286]">Chave Privada PEM (opcional)</span>
                <textarea
                  rows={3}
                  value={privateKey}
                  onChange={(e) => setPrivateKey(e.target.value)}
                  placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"
                  className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 font-mono text-xs text-[#263445]"
                />
              </label>
            </div>
          )}

          {(connectorType === "wmi" || connectorType === "winrm") && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">Usuário Windows *</span>
                  <input
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ex.: svc_inventory"
                    className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">Domínio AD (opcional)</span>
                  <input
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="CORP"
                    className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">
                    Senha {editing ? "(vazio para manter)" : "*"}
                  </span>
                  <input
                    type="password"
                    required={!editing}
                    value={secretMain}
                    onChange={(e) => setSecretMain(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                  />
                </label>
                {connectorType === "wmi" ? (
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#607286]">Namespace WMI</span>
                    <input
                      value={namespace}
                      onChange={(e) => setNamespace(e.target.value)}
                      className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                    />
                  </label>
                ) : (
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#607286]">Porta WinRM</span>
                    <input
                      type="number"
                      value={port}
                      onChange={(e) => setPort(e.target.value)}
                      className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                    />
                  </label>
                )}
              </div>
              {connectorType === "winrm" && (
                <div className="flex flex-wrap gap-4 text-xs text-[#263445]">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useHttps}
                      onChange={(e) => setUseHttps(e.target.checked)}
                      className="h-4 w-4 accent-[#2196F3]"
                    />
                    <span>Usar HTTPS (porta 5986)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={verifySsl}
                      onChange={(e) => setVerifySsl(e.target.checked)}
                      className="h-4 w-4 accent-[#2196F3]"
                    />
                    <span>Validar certificado TLS</span>
                  </label>
                </div>
              )}
            </div>
          )}

          {connectorType === "virtualization_api" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">Plataforma</span>
                  <select
                    value={virtProvider}
                    onChange={(e) => setVirtProvider(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAF2] bg-white px-3 py-2 text-sm text-[#263445]"
                  >
                    <option value="proxmox">Proxmox VE</option>
                    <option value="vmware">VMware vSphere / ESXi</option>
                    <option value="hyperv">Hyper-V / REST Genérico</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">URL do Endpoint *</span>
                  <input
                    required
                    value={endpointUrl}
                    onChange={(e) => setEndpointUrl(e.target.value)}
                    placeholder="https://pve.empresa.local:8006"
                    className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">Usuário ou Token ID *</span>
                  <input
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="root@pam!ecmdb ou administrator@vsphere.local"
                    className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">
                    Senha ou Token Secret {editing ? "(vazio para manter)" : "*"}
                  </span>
                  <input
                    type="password"
                    required={!editing}
                    value={secretMain}
                    onChange={(e) => setSecretMain(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#263445] cursor-pointer">
                <input
                  type="checkbox"
                  checked={verifySsl}
                  onChange={(e) => setVerifySsl(e.target.checked)}
                  className="h-4 w-4 accent-[#2196F3]"
                />
                <span>Validar certificado TLS do hypervisor</span>
              </label>
            </div>
          )}

          {connectorType === "cloud_api" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">Provedor Cloud</span>
                  <select
                    value={cloudProvider}
                    onChange={(e) => setCloudProvider(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAF2] bg-white px-3 py-2 text-sm text-[#263445]"
                  >
                    <option value="aws">Amazon Web Services (EC2)</option>
                    <option value="azure">Microsoft Azure (ARM)</option>
                    <option value="gcp">Google Cloud (Compute)</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">Região</span>
                  <input
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="us-east-1"
                    className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                  />
                </label>
              </div>
              {cloudProvider === "azure" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#607286]">Tenant ID *</span>
                    <input
                      required
                      value={tenantId}
                      onChange={(e) => setTenantId(e.target.value)}
                      className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#607286]">Subscription ID *</span>
                    <input
                      required
                      value={subscriptionId}
                      onChange={(e) => setSubscriptionId(e.target.value)}
                      className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                    />
                  </label>
                </div>
              )}
              {cloudProvider === "gcp" && (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">GCP Project ID *</span>
                  <input
                    required
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                  />
                </label>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {cloudProvider !== "gcp" && (
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#607286]">
                      {cloudProvider === "aws" ? "Access Key ID *" : "Client ID *"}
                    </span>
                    <input
                      required
                      value={accessKeyId}
                      onChange={(e) => setAccessKeyId(e.target.value)}
                      className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                    />
                  </label>
                )}
                <label className={`block space-y-1 ${cloudProvider === "gcp" ? "sm:col-span-2" : ""}`}>
                  <span className="text-xs font-semibold text-[#607286]">
                    {cloudProvider === "gcp"
                      ? "Bearer / OAuth2 Token"
                      : cloudProvider === "aws"
                      ? "Secret Access Key"
                      : "Client Secret"}{" "}
                    {editing ? "(vazio para manter)" : "*"}
                  </span>
                  <input
                    type="password"
                    required={!editing}
                    value={secretMain}
                    onChange={(e) => setSecretMain(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                  />
                </label>
              </div>
            </div>
          )}

          {connectorType === "external_inventory_api" && (
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#607286]">URL da API Externa *</span>
                <input
                  required
                  value={endpointUrl}
                  onChange={(e) => setEndpointUrl(e.target.value)}
                  placeholder="https://mdm.empresa.local/api/v1/devices"
                  className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                />
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">Autenticação</span>
                  <select
                    value={authType}
                    onChange={(e) => setAuthType(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAF2] bg-white px-3 py-2 text-sm text-[#263445]"
                  >
                    <option value="bearer">Bearer Token</option>
                    <option value="api_key">API Key (Header)</option>
                    <option value="basic">Basic Auth</option>
                    <option value="none">Sem autenticação</option>
                  </select>
                </label>
                {authType === "api_key" && (
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#607286]">Nome do Header</span>
                    <input
                      value={headerName}
                      onChange={(e) => setHeaderName(e.target.value)}
                      className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                    />
                  </label>
                )}
                {authType === "basic" && (
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#607286]">Usuário</span>
                    <input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                    />
                  </label>
                )}
              </div>
              {authType !== "none" && (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#607286]">
                    Token / Chave / Senha {editing ? "(vazio para manter)" : "*"}
                  </span>
                  <input
                    type="password"
                    required={!editing}
                    value={secretMain}
                    onChange={(e) => setSecretMain(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAF2] px-3 py-2 text-sm text-[#263445]"
                  />
                </label>
              )}
              <label className="flex items-center gap-2 text-xs text-[#263445] cursor-pointer">
                <input
                  type="checkbox"
                  checked={verifySsl}
                  onChange={(e) => setVerifySsl(e.target.checked)}
                  className="h-4 w-4 accent-[#2196F3]"
                />
                <span>Validar certificado TLS</span>
              </label>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#E3EAF2] pt-3">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                "Salvar no Cofre"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
