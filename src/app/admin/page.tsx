'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, Users, Settings, Database, Activity, Sparkles, AlertCircle } from 'lucide-react';

interface Client {
  id: string;
  name: string;
  slug: string;
  active_tier: string;
  google_calendar_id: string;
  brand_description: string;
  created_at: string;
}

export default function AdminPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [calendarId, setCalendarId] = useState('');
  const [tier, setTier] = useState('basic');
  const [description, setDescription] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#6366f1');

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setClients(data || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Erro ao carregar clientes do Supabase.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !slug) {
      alert('Nome e slug são obrigatórios');
      return;
    }

    try {
      const { error } = await supabase
        .from('clients')
        .insert({
          name,
          slug: slug.toLowerCase().replace(/\s+/g, '-'),
          google_calendar_id: calendarId || null,
          active_tier: tier,
          brand_description: description,
          brand_identity: {
            colors: {
              primary: primaryColor,
              text: '#f8fafc',
              background: '#0b0f19'
            },
            font: 'Outfit',
            toneOfVoice: 'Profissional e acolhedor'
          }
        });

      if (error) throw error;

      // Reset form
      setName('');
      setSlug('');
      setCalendarId('');
      setDescription('');
      setShowAddForm(false);
      
      // Refresh list
      fetchClients();
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Erro ao criar cliente');
    }
  };

  // Pre-seed helper for easy testing
  const seedMockClient = async () => {
    try {
      const mockSlug = 'clinica-viva-' + Math.floor(Math.random() * 1000);
      const { data, error } = await supabase
        .from('clients')
        .insert({
          name: 'Clínica Viva Bem',
          slug: mockSlug,
          google_calendar_id: 'primary',
          active_tier: 'intermediate',
          brand_description: 'Clínica de estética e bem-estar focada em tratamentos faciais, massagens relaxantes e cuidados corporais holísticos. Nosso público-alvo são mulheres de 25 a 50 anos que buscam autocuidado e rejuvenescimento saudável.',
          brand_identity: {
            colors: {
              primary: '#10b981',
              text: '#f8fafc',
              background: '#090d16'
            },
            font: 'Plus Jakarta Sans',
            toneOfVoice: 'Empático, acolhedor, sofisticado e educativo.'
          },
          feedback_rules: [
            'Evitar usar exclamações exageradas em todos os títulos.',
            'Focar nos benefícios à saúde da pele e não apenas em vaidade superficial.'
          ]
        })
        .select()
        .single();

      if (error) throw error;

      // Create a default landing page for this client
      if (data) {
        await supabase
          .from('landing_pages')
          .insert({
            client_id: data.id,
            headline: 'Rejuvenesça sua pele de forma natural e saudável',
            subheadline: 'Agende uma avaliação facial gratuita com nossas especialistas e descubra o protocolo de bem-estar ideal para você.',
            cta_destination: 'calendar',
            is_published: true,
            sections: {
              benefits: [
                { title: 'Tecnologia Avançada', description: 'Tratamentos de ponta com eficácia clínica comprovada para rejuvenescimento.' },
                { title: 'Profissionais Especialistas', description: 'Nossa equipe de biomédicas estetas garante segurança máxima em cada aplicação.' },
                { title: 'Bem-estar Holístico', description: 'Ambiente planejado para relaxamento físico, mental e regeneração de energia.' }
              ],
              testimonials: [
                { author: 'Camila Rodrigues', role: 'Cliente Mensal', text: 'Os resultados na minha pele foram incríveis logo no primeiro mês. O atendimento é primoroso!' }
              ]
            }
          });
      }

      alert('Cliente Clinica Viva Bem criado com sucesso!');
      fetchClients();
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Erro ao semear banco');
    }
  };

  return (
    <div className="min-h-screen bg-[#070b13] py-10">
      <div className="container max-w-5xl">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10 border-b border-white/5 pb-6">
          <div>
            <div className="flex items-center gap-2 text-indigo-400 mb-1">
              <Database size={16} />
              <span className="text-xs uppercase tracking-widest font-extrabold">Painel do Administrador</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Gestão de Clientes (PMEs)</h1>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={seedMockClient}
              className="btn btn-secondary px-5 py-2.5 text-xs flex items-center gap-2 rounded-full"
            >
              <Sparkles size={14} /> Semear Clinica Mock
            </button>
            <button 
              onClick={() => setShowAddForm(!showAddForm)}
              className="btn btn-primary px-5 py-2.5 text-xs flex items-center gap-2 rounded-full"
            >
              <Plus size={14} /> Adicionar Inquilino
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl mb-6 flex items-center gap-3 text-red-400 text-sm">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Add Client Form */}
        {showAddForm && (
          <div className="glass-card mb-8 animate-fade-in">
            <h3 className="text-lg font-bold mb-6">Cadastrar Nova PME</h3>
            <form onSubmit={handleAddClient} className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="form-group">
                <label className="form-label">Nome da PME</label>
                <input 
                  type="text" 
                  required 
                  placeholder="Ex: Clínica Derme"
                  value={name} 
                  onChange={e => {
                    setName(e.target.value);
                    if(!slug) setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'));
                  }}
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Slug de URL (único)</label>
                <input 
                  type="text" 
                  required 
                  placeholder="ex: clinica-derme"
                  value={slug} 
                  onChange={e => setSlug(e.target.value)}
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Google Calendar ID</label>
                <input 
                  type="text" 
                  placeholder="Ex: primary ou email@gmail.com"
                  value={calendarId} 
                  onChange={e => setCalendarId(e.target.value)}
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Plano Ativo</label>
                <select 
                  value={tier} 
                  onChange={e => setTier(e.target.value)}
                  className="form-select"
                >
                  <option value="basic">Basic (WhatsApp Chatbot)</option>
                  <option value="intermediate">Intermediate (WhatsApp + Content)</option>
                  <option value="premium">Premium (Full Automation Agency)</option>
                </select>
              </div>
              <div className="form-group md:col-span-2">
                <label className="form-label">Descrição de Marca / Proposta de Valor</label>
                <textarea 
                  rows={3}
                  placeholder="Descreva o nicho, tom de voz e regras de negócios da PME..."
                  value={description} 
                  onChange={e => setDescription(e.target.value)}
                  className="form-textarea" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Cor Principal da Identidade (Hex)</label>
                <div className="flex gap-3">
                  <input 
                    type="color" 
                    value={primaryColor} 
                    onChange={e => setPrimaryColor(e.target.value)}
                    className="w-12 h-12 bg-transparent border-0 cursor-pointer"
                  />
                  <input 
                    type="text" 
                    value={primaryColor} 
                    onChange={e => setPrimaryColor(e.target.value)}
                    className="form-input flex-grow font-mono" 
                  />
                </div>
              </div>
              <div className="md:col-span-2 flex justify-end gap-3 mt-4">
                <button 
                  type="button" 
                  onClick={() => setShowAddForm(false)}
                  className="btn btn-secondary text-xs"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary text-xs">
                  Salvar Cliente
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Client List */}
        <div className="glass-panel">
          <div className="p-5 border-b border-white/5 flex items-center gap-2">
            <Users size={18} className="text-gray-400" />
            <h3 className="font-bold text-sm text-gray-300">Clientes Ativos ({clients.length})</h3>
          </div>

          {loading ? (
            <div className="p-12 text-center text-gray-500 flex flex-col items-center gap-3">
              <Activity className="animate-spin text-indigo-500" size={24} />
              <span>Conectando com o banco de dados Supabase...</span>
            </div>
          ) : clients.length === 0 ? (
            <div className="p-16 text-center text-gray-500">
              <p className="mb-4">Nenhum inquilino cadastrado no momento.</p>
              <button 
                onClick={seedMockClient}
                className="btn btn-primary text-xs rounded-full px-5 py-2.5"
              >
                Criar Cliente de Exemplo (Seeder)
              </button>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nome / Slug</th>
                    <th>Plano</th>
                    <th>Google Calendar</th>
                    <th>Criado Em</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div className="font-bold">{c.name}</div>
                        <div className="text-xs text-gray-500 font-mono">/{c.slug}</div>
                      </td>
                      <td>
                        <span className={`badge ${c.active_tier === 'premium' ? 'badge-success' : c.active_tier === 'intermediate' ? 'badge-info' : 'badge-warning'}`}>
                          {c.active_tier}
                        </span>
                      </td>
                      <td className="text-xs text-gray-400 font-mono">
                        {c.google_calendar_id || 'Não integrado'}
                      </td>
                      <td className="text-xs text-gray-400">
                        {new Date(c.created_at).toLocaleDateString('pt-BR')}
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <a 
                            href={`/dashboard?clientId=${c.id}`}
                            className="btn btn-glass px-3 py-1.5 text-xs flex items-center gap-1.5"
                          >
                            <Settings size={12} /> Dashboard
                          </a>
                          <a 
                            href={`/lp/${c.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-secondary px-3 py-1.5 text-xs"
                          >
                            LP
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
