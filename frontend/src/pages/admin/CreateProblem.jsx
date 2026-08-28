import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { supabase } from '../../services/supabaseClient';

const newExample = () => ({ sample_input: '', sample_output: '' });
const newTestCase = () => ({ test_input: '', expected_output: '', is_visible: false });

const CreateProblem = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const [form, setForm] = useState({ title: '', description: '', input_format: '', output_format: '', constraints: '', rules: '', difficulty: 'EASY', topic: '', time_limit: 1000, memory_limit: 256, maximum_score: 5, due_date: '', status: 'PUBLISHED' });
  const [examples, setExamples] = useState([newExample()]);
  const [testCases, setTestCases] = useState([newTestCase()]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleCreate = async (event) => {
    event.preventDefault(); setErrorMsg('');
    if (!form.title.trim() || !form.description.trim()) { setErrorMsg('Problem title and description are required.'); return; }
    if (examples.some((row) => Boolean(row.sample_input.trim()) !== Boolean(row.sample_output.trim())) || testCases.some((row) => Boolean(row.test_input.trim()) !== Boolean(row.expected_output.trim()))) { setErrorMsg('Each example and test case must include both input and output.'); return; }
    setSaving(true);
    try {
      const { data, error } = await supabase.from('problems').insert({ ...form, due_date: form.due_date ? new Date(form.due_date).toISOString() : null, created_by: user?.id || null }).select().single();
      if (error) throw error;
      const exampleRows = examples.filter((row) => row.sample_input.trim() || row.sample_output.trim()).map((row, index) => ({ ...row, problem_id: data.id, display_order: index }));
      const testCaseRows = testCases.filter((row) => row.test_input.trim() || row.expected_output.trim()).map((row, index) => ({ ...row, problem_id: data.id, display_order: index }));
      if (exampleRows.length) { const result = await supabase.from('problem_examples').insert(exampleRows); if (result.error) throw result.error; }
      if (testCaseRows.length) { const result = await supabase.from('problem_test_cases').insert(testCaseRows); if (result.error) throw result.error; }
      if (form.status === 'PUBLISHED') await addNotification({ recipient_role: 'USER', title: 'New DSA Problem Posted', message: `Admin posted a new DSA problem: "${form.title}" (${form.difficulty} - ${form.topic}).`, type: 'NEW_PROBLEM', link: '/problems' });
      alert('DSA Problem created successfully!'); navigate('/admin/problems');
    } catch (error) { setErrorMsg(`Failed to create problem: ${error.message}`); } finally { setSaving(false); }
  };

  const statementFields = [['input_format', 'Input Format'], ['output_format', 'Output Format'], ['constraints', 'Constraints'], ['rules', 'Rules / Challenge']];
  return <div>
    <div className="mb-4"><Link to="/admin/problems" className="text-decoration-none text-muted small d-inline-flex align-items-center mb-2"><i className="bi bi-arrow-left me-1"></i> Back to Problems</Link><h3 className="fw-bold mb-1">Create New DSA Problem</h3><p className="text-muted mb-0">Add a complete problem statement and its evaluation data.</p></div>
    {errorMsg && <div className="alert alert-danger py-2 px-3 small rounded-3 mb-4">{errorMsg}</div>}
    <div className="card border-0 shadow-sm"><div className="card-body p-4 p-md-5"><form onSubmit={handleCreate}>
      <TextAreaField label="Problem Title" value={form.title} onChange={(value) => update('title', value)} input required />
      <TextAreaField label="Description" value={form.description} onChange={(value) => update('description', value)} required rows="5" />
      {statementFields.map(([field, label]) => <TextAreaField key={field} label={label} value={form[field]} onChange={(value) => update(field, value)} />)}
      <div className="row g-4 mb-4"><SelectField label="Difficulty" value={form.difficulty} onChange={(value) => update('difficulty', value)} options={['EASY', 'MEDIUM', 'HARD']} /><TextField label="Topic" value={form.topic} onChange={(value) => update('topic', value)} /><NumberField label="Maximum Score" value={form.maximum_score} onChange={(value) => update('maximum_score', value)} /></div>
      <div className="row g-4 mb-4"><NumberField label="Time Limit (ms)" value={form.time_limit} onChange={(value) => update('time_limit', value)} /><NumberField label="Memory Limit (MB)" value={form.memory_limit} onChange={(value) => update('memory_limit', value)} /><TextField label="Due Date" type="date" value={form.due_date} onChange={(value) => update('due_date', value)} /></div>
      <div className="row g-4 mb-4"><SelectField label="Status" value={form.status} onChange={(value) => update('status', value)} options={['PUBLISHED', 'DRAFT']} /></div>
      <Repeatable title="Examples" rows={examples} createRow={newExample} setRows={setExamples} inputLabel="Sample Input" outputLabel="Sample Output" inputKey="sample_input" outputKey="sample_output" />
      <Repeatable title="Test Cases" rows={testCases} createRow={newTestCase} setRows={setTestCases} inputLabel="Test Case Input" outputLabel="Expected Output" inputKey="test_input" outputKey="expected_output" visible />
      <div className="d-flex gap-3 mt-5"><button type="submit" className="btn btn-primary px-4" disabled={saving}>{saving ? 'Creating...' : 'Create Problem'}</button><Link to="/admin/problems" className="btn btn-outline-secondary px-4">Cancel</Link></div>
    </form></div></div>
  </div>;
};

const TextField = ({ label, value, onChange, type = 'text', required = false }) => <div className="col-md-4"><label className="form-label small">{label}{required && ' *'}</label><input type={type} className="form-control" required={required} value={value} onChange={(event) => onChange(event.target.value)} /></div>;
const NumberField = ({ label, value, onChange }) => <TextField label={label} type="number" value={value} onChange={(value) => onChange(Number(value))} />;
const SelectField = ({ label, value, onChange, options }) => <div className="col-md-4"><label className="form-label small">{label}</label><select className="form-select" value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select></div>;
const TextAreaField = ({ label, value, onChange, required = false, rows = '3', input = false }) => input ? <TextField label={label} value={value} onChange={onChange} required={required} /> : <div className="mb-4"><label className="form-label fw-medium small">{label}{required && ' *'}</label><textarea className="form-control" rows={rows} required={required} value={value} onChange={(event) => onChange(event.target.value)} /></div>;
const Repeatable = ({ title, rows, createRow, setRows, inputLabel, outputLabel, inputKey, outputKey, visible = false }) => <section className="mb-5"><div className="d-flex justify-content-between align-items-center mb-3"><h5 className="fw-bold mb-0">{title}</h5><button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setRows([...rows, createRow()])}><i className="bi bi-plus-lg me-1"></i>Add {title.slice(0, -1)}</button></div>{rows.map((row, index) => <div className="border rounded p-3 mb-3" key={index}><div className="d-flex justify-content-between mb-3"><span className="small fw-medium">{title.slice(0, -1)} {index + 1}</span>{rows.length > 1 && <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setRows(rows.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>}</div><div className="row g-3"><div className={visible ? 'col-md-5' : 'col-md-6'}><label className="small text-muted">{inputLabel}</label><textarea className="form-control" rows="3" value={row[inputKey]} onChange={(event) => setRows(rows.map((item, itemIndex) => itemIndex === index ? { ...item, [inputKey]: event.target.value } : item))} /></div><div className={visible ? 'col-md-5' : 'col-md-6'}><label className="small text-muted">{outputLabel}</label><textarea className="form-control" rows="3" value={row[outputKey]} onChange={(event) => setRows(rows.map((item, itemIndex) => itemIndex === index ? { ...item, [outputKey]: event.target.value } : item))} /></div>{visible && <div className="col-md-2"><div className="form-check mt-4"><input className="form-check-input" type="checkbox" checked={row.is_visible} onChange={(event) => setRows(rows.map((item, itemIndex) => itemIndex === index ? { ...item, is_visible: event.target.checked } : item))} /><label className="form-check-label small">Visible</label></div></div>}</div></div>)}</section>;

export default CreateProblem;