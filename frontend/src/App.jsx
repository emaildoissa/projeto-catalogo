import { useState } from 'react';
import { ShoppingCart, Send, Plus, Minus, ArrowLeft, User, LogOut, Search, Lock, Edit3, Save, X, Users, ZoomIn } from 'lucide-react';
import Admin from './Admin';
import Clients from './Clients';

export default function App() {
  const [screen, setScreen] = useState('login'); 
  const [user, setUser] = useState(null);
  const [distributors, setDistributors] = useState([]);
  const [selectedDistributor, setSelectedDistributor] = useState(null);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdminFlow, setIsAdminFlow] = useState(false);
  
  // Estado para o Modal de Produto (Zoom)
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [isCreatingDist, setIsCreatingDist] = useState(false);
  const [newDist, setNewDist] = useState({ name: '', logo_url: '' });

  // --- LOGIN ---
  const handleClientLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:8080/login', {
        method: 'POST', body: JSON.stringify({ username: e.target.username.value, password: e.target.password.value })
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setIsAdminFlow(false);
        fetchDistributors(data.user.id);
      } else { alert("Usuário ou senha inválidos"); }
    } catch (error) { alert("Erro conexão"); }
  };

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (e.target.password.value === 'admin') {
      setUser({ name: 'Super Admin', id: 1 });
      setIsAdminFlow(true);
      fetchDistributors(1); 
    } else { alert("Senha incorreta"); }
  };

  const fetchDistributors = async (userId) => {
    const res = await fetch(`http://localhost:8080/distributors?user_id=${userId}`);
    setDistributors(await res.json());
    setScreen('distributors');
  };

  const createDistributor = async (e) => {
    e.preventDefault();
    const payload = { name: newDist.name, logo_url: newDist.logo_url || 'https://placehold.co/100?text=Nova' };
    await fetch('http://localhost:8080/distributors', { method: 'POST', body: JSON.stringify(payload) });
    setIsCreatingDist(false); setNewDist({ name: '', logo_url: '' }); fetchDistributors(1); 
  };

  const selectDistributor = (dist) => {
    setSelectedDistributor(dist);
    fetchProducts(dist.id);
    setCart({}); 
    setScreen(isAdminFlow ? 'admin_panel' : 'catalog');
  };

  const fetchProducts = async (distId) => {
    try {
      const res = await fetch(`http://localhost:8080/products?distributor_id=${distId}`);
      const data = await res.json();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) { setProducts([]); }
  };

  const updateCart = (product, change) => {
    setCart(prev => {
      const currentQty = prev[product.sku]?.qty || 0;
      const newQty = Math.max(0, currentQty + change);
      if (newQty === 0) { const n = { ...prev }; delete n[product.sku]; return n; }
      return { ...prev, [product.sku]: { ...product, qty: newQty } };
    });
  };

  const total = Object.values(cart).reduce((acc, item) => acc + (item.price * item.qty), 0);
  
  const checkout = () => {
    let msg = `*PEDIDO - ${selectedDistributor.name}*\nCliente: ${user.name}\nCNPJ: ${user.cnpj || 'N/A'}\n\n`;
    Object.values(cart).forEach(i => msg += `📦 ${i.qty}x (${i.sku}) ${i.name}\n`);
    msg += `\n💰 Total: R$ ${total.toFixed(2)}`;
    window.open(`https://wa.me/5551993257923?text=${encodeURIComponent(msg)}`, '_blank');
  };

  // --- ROTEAMENTO ---

  if (screen === 'clients_panel') {
    return <Clients onBack={() => setScreen('distributors')} />;
  }

  if (screen === 'admin_panel') {
    return <Admin products={products} refreshProducts={fetchProducts} onBack={() => setScreen('distributors')} distributorId={selectedDistributor.id} />;
  }

  if (screen === 'login') {
    return (
      <div className="min-h-screen bg-blue-900 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-sm">
          <h1 className="text-2xl font-bold text-center text-gray-800 mb-6">Portal de Compras</h1>
          <form onSubmit={handleClientLogin} className="flex flex-col gap-4">
            <input name="username" placeholder="Usuário" className="border p-3 rounded" required />
            <input name="password" type="password" placeholder="Senha" className="border p-3 rounded" required />
            <button className="bg-blue-600 text-white p-3 rounded font-bold">ENTRAR</button>
          </form>
          <div className="mt-6 text-center border-t pt-4">
             <button onClick={() => setScreen('admin_login')} className="text-xs text-gray-400 hover:text-blue-600 flex items-center justify-center gap-1 mx-auto"><Lock size={12} /> Sou o Admin</button>
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'admin_login') {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-xl w-full max-w-sm border-t-4 border-red-500">
          <h1 className="text-xl font-bold text-center mb-6 text-gray-800">Área Restrita</h1>
          <form onSubmit={handleAdminLogin} className="flex flex-col gap-4">
            <input name="password" type="password" placeholder="Senha" className="border p-3 rounded" required />
            <button className="bg-red-600 text-white p-3 rounded font-bold">ACESSAR</button>
          </form>
          <button onClick={() => setScreen('login')} className="mt-4 text-center w-full text-sm text-gray-500">← Voltar</button>
        </div>
      </div>
    );
  }

  if (screen === 'distributors') {
    return (
      <div className="min-h-screen bg-gray-100 p-6">
        <div className="max-w-5xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">{isAdminFlow ? "Painel de Controle" : `Olá, ${user.name}`}</h2>
              <p className="text-gray-500">{isAdminFlow ? "Gerencie catálogos e clientes" : "Escolha um fornecedor:"}</p>
            </div>
            
            <div className="flex gap-2">
              {isAdminFlow && (
                <button onClick={() => setScreen('clients_panel')} className="bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-700 flex items-center gap-2 font-bold">
                  <Users size={18} /> Clientes
                </button>
              )}
              <button onClick={() => setScreen('login')} className="bg-white text-red-500 px-4 py-2 rounded border hover:bg-red-50 flex items-center gap-1"><LogOut size={18} /> Sair</button>
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
            {isAdminFlow && (
              isCreatingDist ? (
                <div className="bg-white p-4 rounded-xl shadow border-2 border-blue-400 flex flex-col gap-2">
                  <h3 className="font-bold text-sm text-blue-800">Nova Distribuidora</h3>
                  <input placeholder="Nome" className="border p-2 rounded text-sm" value={newDist.name} onChange={e => setNewDist({...newDist, name: e.target.value})} />
                  <input placeholder="URL Logo" className="border p-2 rounded text-sm" value={newDist.logo_url} onChange={e => setNewDist({...newDist, logo_url: e.target.value})} />
                  <div className="flex gap-2 mt-2">
                    <button onClick={createDistributor} className="bg-green-600 text-white p-2 rounded flex-1 flex justify-center"><Save size={16}/></button>
                    <button onClick={() => setIsCreatingDist(false)} className="bg-gray-200 text-gray-600 p-2 rounded"><X size={16}/></button>
                  </div>
                </div>
              ) : (isAdminFlow && <div onClick={() => setIsCreatingDist(true)} className="bg-white p-6 rounded-xl shadow border-2 border-dashed border-gray-300 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition min-h-[160px]"><div className="bg-blue-100 text-blue-600 p-3 rounded-full"><Plus size={24} /></div><span className="font-bold text-gray-500">Adicionar Nova</span></div>)
            )}

            {distributors.map(dist => (
              <div key={dist.id} onClick={() => selectDistributor(dist)} className={`bg-white p-6 rounded-xl shadow cursor-pointer flex flex-col items-center gap-4 group transition-all relative ${isAdminFlow ? 'hover:ring-2 ring-red-400' : 'hover:scale-105'}`}>
                <img src={dist.logo_url} className="w-20 h-20 rounded-full bg-gray-50 object-cover border" />
                <span className="font-bold text-lg text-gray-700 text-center">{dist.name}</span>
                {isAdminFlow && <div className="absolute top-2 right-2 text-red-400"><Edit3 size={16}/></div>}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const filteredProducts = products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.sku.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-800 relative">
      <header className="bg-white shadow sticky top-0 z-20 border-b">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <div className="flex justify-between items-center mb-3">
            <button onClick={() => setScreen('distributors')} className="text-gray-500 hover:text-blue-600 flex items-center gap-1 text-sm font-medium"><ArrowLeft size={18} /> Fornecedores</button>
            <div className="flex items-center gap-2 bg-blue-50 text-blue-800 px-3 py-1 rounded-full text-sm font-medium border border-blue-100"><User size={14} /> {user.name}</div>
          </div>
          <div className="flex justify-between items-center gap-4">
            <div className="flex items-center gap-3"><img src={selectedDistributor.logo_url} className="w-10 h-10 rounded-full border" /><h1 className="text-lg font-bold leading-tight">{selectedDistributor.name}</h1></div>
            {total > 0 && <div className="flex items-center gap-2 bg-green-100 text-green-800 px-4 py-2 rounded-full"><ShoppingCart size={18} /><span className="font-bold">R$ {total.toFixed(2)}</span></div>}
          </div>
          <div className="mt-4 relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} /><input type="text" placeholder="Buscar por nome ou SKU..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 rounded-lg border bg-gray-50 focus:ring-2 focus:ring-blue-500 outline-none" /></div>
        </div>
      </header>
      
      <main className="max-w-3xl mx-auto p-4 pb-32">
        <div className="flex flex-col gap-3">
          {filteredProducts.map(product => {
            const qty = cart[product.sku]?.qty || 0;
            return (
              <div key={product.id} className="bg-white rounded-lg p-3 shadow-sm border flex items-center gap-4">
                {/* CLIQUE NA IMAGEM ABRE O MODAL */}
                <div onClick={() => setSelectedProduct(product)} className="h-16 w-16 bg-gray-50 rounded flex-shrink-0 flex items-center justify-center border p-1 cursor-pointer hover:border-blue-400 relative group">
                  <img src={product.image_url || 'https://placehold.co/100'} className="max-h-full max-w-full object-contain mix-blend-multiply" />
                  <div className="absolute inset-0 bg-black/10 hidden group-hover:flex items-center justify-center rounded"><ZoomIn size={16} className="text-white"/></div>
                </div>
                
                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setSelectedProduct(product)}>
                  <span className="text-[10px] font-bold text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200 mb-0.5 inline-block">{product.sku}</span>
                  <h3 className="font-semibold text-gray-900 leading-tight">{product.name}</h3>
                  <p className="text-lg font-bold text-blue-700 mt-0.5">R$ {product.price.toFixed(2)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {qty > 0 && <button onClick={() => updateCart(product, -1)} className="w-8 h-8 flex items-center justify-center bg-gray-100 text-red-500 rounded-full"><Minus size={16}/></button>}
                  {qty > 0 && <span className="font-bold w-6 text-center">{qty}</span>}
                  <button onClick={() => updateCart(product, 1)} className="w-10 h-10 flex items-center justify-center bg-blue-600 text-white rounded-full hover:bg-blue-700 shadow-sm"><Plus size={20}/></button>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* --- MODAL DE ZOOM / DETALHES --- */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setSelectedProduct(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl relative animate-in fade-in zoom-in duration-200" onClick={e => e.stopPropagation()}>
            
            {/* Botão Fechar */}
            <button onClick={() => setSelectedProduct(null)} className="absolute top-4 right-4 bg-gray-100 text-gray-500 p-2 rounded-full hover:bg-red-100 hover:text-red-500 z-10">
              <X size={24} />
            </button>

            {/* Imagem Grande */}
            <div className="bg-gray-50 p-8 flex items-center justify-center border-b">
              <img src={selectedProduct.image_url || 'https://placehold.co/400'} className="max-h-64 object-contain mix-blend-multiply drop-shadow-xl" />
            </div>

            {/* Informações */}
            <div className="p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold bg-gray-200 text-gray-600 px-2 py-1 rounded">{selectedProduct.sku}</span>
                <span className="text-2xl font-black text-blue-700">R$ {selectedProduct.price.toFixed(2)}</span>
              </div>
              <h2 className="text-xl font-bold text-gray-800 mb-6 leading-tight">{selectedProduct.name}</h2>
              
              {/* Controles de Compra Gigantes */}
              <div className="flex items-center justify-between bg-gray-50 p-4 rounded-xl border">
                <span className="font-medium text-gray-500">Quantidade:</span>
                <div className="flex items-center gap-4">
                   <button onClick={() => updateCart(selectedProduct, -1)} className="w-12 h-12 flex items-center justify-center bg-white border border-gray-300 text-red-500 rounded-full shadow-sm active:scale-95 transition-transform"><Minus size={24}/></button>
                   <span className="font-black text-2xl w-8 text-center">{cart[selectedProduct.sku]?.qty || 0}</span>
                   <button onClick={() => updateCart(selectedProduct, 1)} className="w-12 h-12 flex items-center justify-center bg-blue-600 text-white rounded-full shadow-lg active:scale-95 transition-transform"><Plus size={24}/></button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {total > 0 && <div className="fixed bottom-0 left-0 right-0 bg-white p-4 shadow-xl z-30 border-t"><div className="max-w-3xl mx-auto flex justify-between items-center"><span className="text-2xl font-black">R$ {total.toFixed(2)}</span><button onClick={checkout} className="bg-green-600 text-white px-6 py-3 rounded-full font-bold flex gap-2">Enviar Pedido <Send size={18}/></button></div></div>}
    </div>
  );
}
