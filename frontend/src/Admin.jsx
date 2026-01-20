import { useState, useRef } from 'react';
import { Trash2, Save, ArrowLeft, FileUp, Edit, XCircle } from 'lucide-react';

export default function Admin({ products = [], refreshProducts, onBack, distributorId }) {
  // Estado para controlar se estamos editando (null = criando novo)
  const [editingId, setEditingId] = useState(null);
  
  const [form, setForm] = useState({
    sku: '', name: '', price: '', min_qty: 1, image_url: '', description: ''
  });
  const fileInputRef = useRef(null);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // --- PREPARAR EDIÇÃO ---
  const handleEdit = (product) => {
    setEditingId(product.id); // Marca que estamos editando este ID
    setForm({
      sku: product.sku,
      name: product.name,
      price: product.price,
      min_qty: product.min_qty,
      image_url: product.image_url || '',
      description: '' // Se tiver campo descrição no futuro, poe aqui
    });
    // Rola a tela para o topo para ver o formulário
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- CANCELAR EDIÇÃO ---
  const handleCancelEdit = () => {
    setEditingId(null);
    setForm({ sku: '', name: '', price: '', min_qty: 1, image_url: '', description: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { 
      ...form, 
      distributor_id: distributorId, 
      price: parseFloat(form.price), 
      min_qty: parseInt(form.min_qty) 
    };

    try {
      let url = 'http://localhost:8080/products';
      let method = 'POST';

      // Se estiver editando, muda a URL e o Método
      if (editingId) {
        url = `http://localhost:8080/products/${editingId}`;
        method = 'PUT';
      }

      const res = await fetch(url, {
        method: method, 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        alert(editingId ? "Produto Atualizado!" : "Produto Criado!");
        handleCancelEdit(); // Limpa o form e sai do modo edição
        refreshProducts(distributorId);
      } else {
        alert("Erro ao salvar.");
      }
    } catch (error) { console.error(error); }
  };

  const handleDelete = async (id) => {
    if(!confirm("Deletar produto?")) return;
    await fetch(`http://localhost:8080/products/${id}`, { method: 'DELETE' });
    refreshProducts(distributorId);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('distributor_id', distributorId);

    try {
      const res = await fetch('http://localhost:8080/products/upload', { method: 'POST', body: formData });
      const data = await res.json();
      alert(data.message || "Processamento concluído!");
      await refreshProducts(distributorId); 
      e.target.value = null; 
    } catch (error) { alert("Erro ao enviar arquivo"); }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Painel Administrativo</h2>
          <div className="flex gap-2">
            <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".csv" className="hidden" />
            <button type="button" onClick={() => fileInputRef.current.click()} className="bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-700 flex items-center gap-2 font-bold">
              <FileUp size={18} /> Importar CSV
            </button>
            <button type="button" onClick={onBack} className="bg-white text-gray-600 px-4 py-2 rounded shadow border hover:bg-gray-50 flex items-center gap-2">
              <ArrowLeft size={18} /> Voltar
            </button>
          </div>
        </div>

        {/* Formulário (Muda de cor se estiver Editando) */}
        <div className={`p-6 rounded-lg shadow-md mb-8 border transition-colors ${editingId ? 'bg-yellow-50 border-yellow-200' : 'bg-white border-gray-200'}`}>
          <div className="flex justify-between items-center mb-4">
            <h3 className={`text-lg font-semibold ${editingId ? 'text-yellow-800' : 'text-blue-800'}`}>
              {editingId ? 'Editando Produto' : 'Cadastrar Novo Produto'}
            </h3>
            {editingId && (
              <button onClick={handleCancelEdit} type="button" className="text-sm text-gray-500 hover:text-red-500 flex items-center gap-1">
                <XCircle size={16} /> Cancelar Edição
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input name="sku" placeholder="Código (SKU)" value={form.sku} onChange={handleChange} className="border p-2 rounded" required />
            <input name="name" placeholder="Nome do Produto" value={form.name} onChange={handleChange} className="border p-2 rounded" required />
            <input name="price" type="number" step="0.01" placeholder="Preço (R$)" value={form.price} onChange={handleChange} className="border p-2 rounded" required />
            <input name="min_qty" type="number" placeholder="Mínimo (ex: 1)" value={form.min_qty} onChange={handleChange} className="border p-2 rounded" required />
            <input name="image_url" placeholder="URL da Foto (Link)" value={form.image_url} onChange={handleChange} className="border p-2 rounded col-span-2" />
            
            <button type="submit" className={`p-3 rounded font-bold col-span-2 flex justify-center gap-2 mt-2 text-white shadow transition-all ${editingId ? 'bg-yellow-600 hover:bg-yellow-700' : 'bg-green-600 hover:bg-green-700'}`}>
              <Save size={20} /> {editingId ? 'Atualizar Produto' : 'Salvar Produto'}
            </button>
          </form>
        </div>

        {/* Lista */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Produto</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">SKU</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Preço</th>
                <th className="px-6 py-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {Array.isArray(products) && products.map((p) => (
                <tr key={p.id} className={editingId === p.id ? "bg-yellow-50" : ""}>
                  <td className="px-6 py-4 flex items-center gap-3">
                    <img src={p.image_url || 'https://placehold.co/50'} className="h-10 w-10 rounded object-contain border" />
                    <span className="text-sm font-medium text-gray-900">{p.name}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{p.sku}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">R$ {p.price.toFixed(2)}</td>
                  <td className="px-6 py-4 text-right flex justify-end gap-2">
                    
                    {/* BOTÃO EDITAR */}
                    <button onClick={() => handleEdit(p)} className="text-blue-600 hover:text-blue-900 bg-blue-50 p-2 rounded-full" title="Editar">
                      <Edit size={16} />
                    </button>

                    {/* BOTÃO DELETAR */}
                    <button onClick={() => handleDelete(p.id)} className="text-red-600 hover:text-red-900 bg-red-50 p-2 rounded-full" title="Excluir">
                      <Trash2 size={16} />
                    </button>

                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
