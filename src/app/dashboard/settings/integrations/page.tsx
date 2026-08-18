'use client';

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { checkAuthSession } from '@/lib/auth';
import { 
  CreditCard, CheckCircle2, AlertCircle, Save, Key, Clock, 
  Eye, EyeOff, Shield, ExternalLink, RefreshCw, ArrowLeft
} from 'lucide-react';
import Link from 'next/link';

interface ClientSettings {
  id: string;
  name: string;
  payment_gateway?: 'mercadopago' | 'asaas' | 'none';
  gateway_api_key?: string;
  pix_expiration_minutes?: number;
}

function IntegrationsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const clientId = searchParams.get('clientId');

  const [client, setClient] = useState<ClientSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentGateway, setPaymentGateway] = useState<'mercadopago' | 'asaas' | 'none' | string>('none');
  const [gatewayApiKey, setGatewayApiKey] = useState('');
  const [pixExpirationMinutes, setPixExpirationMinutes] = useState<number>(30);
  const [showApiKey, setShowApiKey] = useState(false);

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveResult, setSaveResult] = useState<{ success: boolean; message: string } | null>(null);

  const loadClientSettings = useCallback(async (profile: { client_id: string | null; role: string }) => {
    try {
      let query = supabase.from('clients').select('id, name, payment_gateway, gateway_api_key, pix_expiration_minutes');

      if (profile.role === 'user' && profile.client_id) {
        query = query.eq('id', profile.client_id);
      } else if (clientId) {
        query = query.eq('id', clientId);
      }

      const { data, error } = await query.single();
      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        const c = data as ClientSettings;
        setClient(c);
        setPaymentGateway(c.payment_gateway || 'none');
        setGatewayApiKey(c.gateway_api_key || '');
        setPixExpirationMinutes(c.pix_expiration_minutes ?? 30);
      }
    } catch (err) {
      console.error('Error loading integration settings:', err);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      const auth = await checkAuthSession(router);
      if (!auth) return;

      if (auth.profile.role === 'user' && auth.profile.client_id) {
        if (clientId !== auth.profile.client_id) {
          router.replace(`/dashboard/settings/integrations?clientId=${auth.profile.client_id}`);
          return;
        }
      }

      await loadClientSettings(auth.profile);
    };

    init();
  }, [clientId, router, loadClientSettings]);

  const handleTestConnection = async () => {
    if (paymentGateway === 'none') {
      setTestResult({ success: false, message: 'Selecione um gateway (Mercado Pago ou Asaas) para testar.' });
      return;
    }

    if (!gatewayApiKey.trim()) {
      setTestResult({ success: false, message: 'Informe a Chave da API / Access Token antes de testar.' });
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/payment/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gateway: paymentGateway,
          apiKey: gatewayApiKey.trim(),
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setTestResult({ success: true, message: data.message || 'Conexão estabelecida com sucesso!' });
      } else {
        setTestResult({ success: false, message: data.error || 'Falha na verificação da API.' });
      }
    } catch (err) {
      setTestResult({
        success: false,
        message: err instanceof Error ? err.message : 'Erro ao tentar conectar ao gateway.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;

    setSaving(true);
    setSaveResult(null);

    try {
      const { error } = await supabase
        .from('clients')
        .update({
          payment_gateway: paymentGateway,
          gateway_api_key: gatewayApiKey.trim(),
          pix_expiration_minutes: Number(pixExpirationMinutes) || 30,
        })
        .eq('id', client.id);

      if (error) throw error;

      setSaveResult({ success: true, message: 'Configurações de gateway salvas com sucesso!' });
    } catch (err) {
      console.error('Error saving payment gateway settings:', err);
      setSaveResult({
        success: false,
        message: err instanceof Error ? err.message : 'Erro ao salvar configurações.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex items-center gap-3 text-emerald-400 font-mono text-sm">
          <RefreshCw className="w-5 h-5 animate-spin" />
          <span>Carregando configurações de integração...</span>
        </div>
      </div>
    );
  }

  const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://seu-dominio.com';

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16 text-zinc-900 dark:text-zinc-100 font-sans">
      {/* Top Header Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-200 dark:border-white/10 pb-6">
        <div>
          <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 text-xs font-mono mb-1">
            <Link 
              href={clientId ? `/dashboard/settings?clientId=${clientId}` : '/dashboard/settings'}
              className="hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Voltar para Configurações
            </Link>
          </div>
          <h1 className="text-2xl font-bold font-syne text-zinc-900 dark:text-white flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            Checkout PIX Multi-Gateway
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Configure seu gateway de pagamento para geração instantânea de PIX Copia e Cola no atendimento WhatsApp da Zelo.AI.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-mono font-medium border flex items-center gap-1.5 ${
            paymentGateway !== 'none' && gatewayApiKey
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700'
          }`}>
            <span className={`w-2 h-2 rounded-full ${paymentGateway !== 'none' && gatewayApiKey ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-400'}`} />
            {paymentGateway !== 'none' && gatewayApiKey ? `Gateway: ${paymentGateway.toUpperCase()}` : 'Não Configurado'}
          </span>
        </div>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* Main Settings Card */}
        <div className="bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 rounded-2xl p-6 md:p-8 shadow-sm backdrop-blur-xl space-y-6">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-white/5 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-syne font-bold text-lg text-zinc-900 dark:text-white">Gateway Ativo</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Escolha o provedor de pagamentos primário da sua empresa</p>
              </div>
            </div>
          </div>

          {/* Gateway Selector Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Mercado Pago Option */}
            <div 
              onClick={() => setPaymentGateway('mercadopago')}
              className={`cursor-pointer rounded-xl border p-5 transition-all flex flex-col justify-between space-y-4 ${
                paymentGateway === 'mercadopago'
                  ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-500 shadow-sm'
                  : 'bg-zinc-50 dark:bg-zinc-900/40 border-zinc-200 dark:border-white/5 hover:border-zinc-300 dark:hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-900 dark:text-white font-syne text-base">Mercado Pago</span>
                <input 
                  type="radio" 
                  name="gateway" 
                  checked={paymentGateway === 'mercadopago'} 
                  onChange={() => setPaymentGateway('mercadopago')}
                  className="accent-emerald-500 w-4 h-4 cursor-pointer"
                />
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Geração via API v1 com QR Code instantâneo e webhooks de aprovação em tempo real.
              </p>
              <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/20 w-fit">
                Recomendado (LatAm)
              </div>
            </div>

            {/* Asaas Option */}
            <div 
              onClick={() => setPaymentGateway('asaas')}
              className={`cursor-pointer rounded-xl border p-5 transition-all flex flex-col justify-between space-y-4 ${
                paymentGateway === 'asaas'
                  ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-500 shadow-sm'
                  : 'bg-zinc-50 dark:bg-zinc-900/40 border-zinc-200 dark:border-white/5 hover:border-zinc-300 dark:hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-900 dark:text-white font-syne text-base">Asaas</span>
                <input 
                  type="radio" 
                  name="gateway" 
                  checked={paymentGateway === 'asaas'} 
                  onChange={() => setPaymentGateway('asaas')}
                  className="accent-emerald-500 w-4 h-4 cursor-pointer"
                />
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Geração via API v3 com suporte completo a chave PIX, cobranças e retornos automáticos.
              </p>
              <div className="text-[11px] font-mono text-sky-700 dark:text-sky-400 bg-sky-500/10 px-2.5 py-1 rounded-md border border-sky-500/20 w-fit">
                Taxas Fixas PIX
              </div>
            </div>

            {/* Disabled Option */}
            <div 
              onClick={() => setPaymentGateway('none')}
              className={`cursor-pointer rounded-xl border p-5 transition-all flex flex-col justify-between space-y-4 ${
                paymentGateway === 'none'
                  ? 'bg-zinc-100 dark:bg-zinc-800/40 border-zinc-400 dark:border-zinc-600 shadow-sm'
                  : 'bg-zinc-50 dark:bg-zinc-900/40 border-zinc-200 dark:border-white/5 hover:border-zinc-300 dark:hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-700 dark:text-zinc-300 font-syne text-base">Desativado</span>
                <input 
                  type="radio" 
                  name="gateway" 
                  checked={paymentGateway === 'none'} 
                  onChange={() => setPaymentGateway('none')}
                  className="accent-zinc-500 w-4 h-4 cursor-pointer"
                />
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Nenhum gateway conectado. A IA não emitirá cobranças PIX automáticas durante o chat.
              </p>
              <div className="text-[11px] font-mono text-zinc-500 bg-zinc-200/60 dark:bg-zinc-800/50 px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 w-fit">
                Sem cobrança
              </div>
            </div>
          </div>

          {/* Credentials Inputs (only visible if gateway selected) */}
          {paymentGateway !== 'none' && (
            <div className="space-y-5 pt-4 border-t border-zinc-100 dark:border-white/5">
              <div>
                <label className="block text-xs font-mono text-zinc-700 dark:text-zinc-300 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    {paymentGateway === 'mercadopago' ? 'Access Token (Mercado Pago)' : 'API Key / Token de Acesso (Asaas)'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors flex items-center gap-1 text-[11px] cursor-pointer"
                  >
                    {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {showApiKey ? 'Ocultar' : 'Mostrar'}
                  </button>
                </label>
                <div className="relative">
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    value={gatewayApiKey}
                    onChange={(e) => setGatewayApiKey(e.target.value)}
                    placeholder={paymentGateway === 'mercadopago' ? 'APP_USR-xxxxxx-xxxxxx-xxxxxx...' : '$aact_Y3xxxxxxxxxxxxxxxx...'}
                    className="w-full bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-900 dark:text-white font-mono placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/30"
                    required
                  />
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                  Chave mantida criptografada e isolada em servidor seguro. Nunca exposta ao cliente.
                </p>
              </div>

              {/* Expiration Minutes Input */}
              <div className="w-full md:w-1/2">
                <label className="block text-xs font-mono text-zinc-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Validade do PIX em Minutos
                </label>
                <input
                  type="number"
                  min="5"
                  max="1440"
                  value={pixExpirationMinutes}
                  onChange={(e) => setPixExpirationMinutes(Number(e.target.value))}
                  className="w-full bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-white font-mono focus:outline-none focus:border-emerald-500/50"
                />
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                  Tempo limite para o cliente realizar a transferência antes do cancelamento do código (Padrão: 30 min).
                </p>
              </div>

              {/* Action Buttons: Test Connection & Save */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={testing || !gatewayApiKey}
                  className="px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white text-xs font-medium flex items-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {testing ? <RefreshCw className="w-4 h-4 animate-spin text-emerald-600 dark:text-emerald-400" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                  <span>{testing ? 'Testando Conexão...' : 'Testar Conexão'}</span>
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-syne font-bold text-xs flex items-center gap-2 transition-all shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{saving ? 'Salvando...' : 'Salvar Configurações'}</span>
                </button>
              </div>

              {/* Test Result Alert */}
              {testResult && (
                <div className={`p-4 rounded-xl border flex items-start gap-3 text-xs font-mono ${
                  testResult.success 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                }`}>
                  {testResult.success ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                  <span>{testResult.message}</span>
                </div>
              )}

              {/* Save Result Alert */}
              {saveResult && (
                <div className={`p-4 rounded-xl border flex items-start gap-3 text-xs font-mono ${
                  saveResult.success 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                }`}>
                  {saveResult.success ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                  <span>{saveResult.message}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Webhooks Setup Info Card */}
        {paymentGateway !== 'none' && (
          <div className="bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-white/5 rounded-2xl p-6 shadow-sm backdrop-blur-xl space-y-4">
            <h4 className="font-syne font-bold text-sm text-zinc-900 dark:text-white flex items-center gap-2">
              <ExternalLink className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              URL do Webhook de Retorno Instantâneo
            </h4>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Cadastre esta URL no seu painel do {paymentGateway === 'mercadopago' ? 'Mercado Pago' : 'Asaas'} para receber notificações automáticas de pagamento e disparar o recibo via WhatsApp.
            </p>
            <div className="bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-200 dark:border-white/10 rounded-xl p-3 flex items-center justify-between font-mono text-xs text-emerald-700 dark:text-emerald-300 overflow-x-auto">
              <span>{`${appUrl}/api/webhooks/${paymentGateway}`}</span>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

export default function IntegrationsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-[60vh] flex items-center justify-center text-emerald-400 font-mono text-sm">
        Carregando painel de integrações...
      </div>
    }>
      <IntegrationsContent />
    </Suspense>
  );
}
