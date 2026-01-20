import { useState, useEffect } from 'react';
import { Save, ArrowLeft, Users, CheckSquare, Square } from 'lucide-react';

export default function Clients({ onBack }) {
  const [users, setUsers] = useState([]);
  const [distributors, setDistributors] = useState([]);
  
  // Estado do Formulário
  const [form, setForm] = useState({
    name: '', cnpj: '', address: '', phone: '',
    username: '', password: '',
    permissions: [] // Array de IDs das lojas
  });

  useEffect(() => {
    fetchUsers();
    fetchDistributors();
  }, []);

  const fetchUsers = async () => {
    const res = await fetch('http://localhost:8080/users');
    setUsers(await res.json());
  };

  const fetchDistributors = async () => {
    // Pega todas as distribuidoras (passando user 1 que é admin)
    const res = await fetch('http://localhost:8080/distributors?user_id=1');
    setDistributors(await res.json());
  };

  const handleTogglePermission = (distId) => {
    setForm(prev => {
      const exists = prev.permissions.includes(distId);
      if (exists) {
        return { ...prev, permissions: prev.permissions.filter(id => id !== distId) };
      } else {
        return { ...prev, permissions: [...prev.permissions, distId] };
      }
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:8080/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      
      if (res.ok) {
        alert("Cliente Cadastrado!");
        setForm({ name: '', cnpj: '', address: '', phone: '', username: '', password: '', permissions: [] });
        fetchUsers();
      } else {
        alert("Erro ao criar (Login já existe?)");
      }
    } catch (error) { alert("Erro de conexão"); }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Users className="text-blue-600" /> Gestão de Clientes
            </h2>
            <p className="text-gray-500">Cadastre empresas e defina acessos.</p>
          </div>
          <button onClick={onBack} className="bg-white text-gray-600 px-4 py-2 rounded shadow border hover:bg-gray-100 flex items-center gap-2">
            <ArrowLeft size={18} /> Voltar
          </button>
        </div>

        {/* Formulário de Cadastro */}
        <div className="bg-white p-6 rounded-xl shadow-md border border-blue-100 mb-8">
          <h3 className="font-bold text-lg text-gray-700 mb-4 border-b pb-2">Novo Cliente</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            <div className="col-span-2 md:col-span-1">
              <label className="text-xs font-bold text-gray-500 uppercase">Razão Social / Nome</label>
              <input className="w-full border p-2 rounded" required 
                value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
            </div>

            <div className="col-span-2 md:col-span-1">
              <label className="text-xs font-bold text-gray-500 uppercase">CNPJ</label>
              <input className="w-full border p-2 rounded" required placeholder="00.000.000/0000-00"
                value={form.cnpj} onChange={e => setForm({...form, cnpj: e.target.value})} />
            </div>

            <div className="col-span-2">
              <label className="text-xs font-bold text-gray-500 uppercase">Endereço Completo</label>
              <input className="w-full border p-2 rounded" placeholder="Rua, Número, Cidade - UF"
                value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 uppercase">Telefone / WhatsApp</label>
              <input className="w-full border p-2 rounded"
                value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
            </div>
             <div className="hidden md:block"></div> {/* Espaçador */}

            <div>
              <label className="text-xs font-bold text-gray-500 uppercase">Login de Acesso</label>
              <input className="w-full border p-2 rounded bg-blue-50" required placeholder="Ex: lojadocarlos"
                value={form.username} onChange={e => setForm({...form, username: e.target.value})} />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 uppercase">Senha Provisória</label>
              <input className="w-full border p-2 rounded bg-blue-50" required type="password"
                value={form.password} onChange={e => setForm({...form, password: e.target.value})} />
            </div>

            {/* SELEÇÃO DE PERMISSÕES */}
            <div className="col-span-2 mt-4 bg-gray-50 p-4 rounded border">
              <label className="text-sm font-bold text-gray-700 mb-2 block">Quais catálogos este cliente pode ver?</label>
              <div className="flex flex-wrap gap-4">
                {distributors.map(d => {
                  const isSelected = form.permissions.includes(d.id);
                  return (
                    <div key={d.id} 
                      onClick={() => handleTogglePermission(d.id)}
                      className={`cursor-pointer flex items-center gap-2 px-4 py-2 rounded border transition-all ${isSelected ? 'bg-blue-100 border-blue-500 text-blue-800' : 'bg-white border-gray-300'}`}
                    >
                      {isSelected ? <CheckSquare size={18}/> : <Square size={18}/>}
                      <span className="font-medium">{d.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <button className="col-span-2 bg-green-600 text-white p-3 rounded font-bold hover:bg-green-700 mt-2 flex justify-center gap-2">
              <Save /> Salvar Cliente e Permissões
            </button>
          </form>
        </div>

        {/* Lista de Clientes */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
           <div className="bg-gray-100 px-6 py-3 font-bold text-gray-600 border-b">Clientes Cadastrados</div>
           <table className="min-w-full text-sm">
             <thead className="bg-gray-50 text-left">
               <tr>
                 <th className="px-6 py-3">Empresa</th>
                 <th className="px-6 py-3">CNPJ</th>
                 <th className="px-6 py-3">Login</th>
                 <th className="px-6 py-3">Contato</th>
               </tr>
             </thead>
             <tbody className="divide-y">
               {users.map(u => (
                 <tr key={u.id}>
                   <td className="px-6 py-3 font-medium">{u.name}</td>
                   <td className="px-6 py-3 text-gray-500">{u.cnpj}</td>
                   <td className="px-6 py-3 text-blue-600 font-mono">{u.username}</td>
                   <td className="px-6 py-3">{u.phone}</td>
                 </tr>
               ))}
             </tbody>
           </table>
        </div>

      </div>
    </div>
  );
}
