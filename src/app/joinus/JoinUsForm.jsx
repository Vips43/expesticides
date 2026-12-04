'use client'
import React, { useState } from 'react';

const positionsOptions = [
  { label: "Select a position", value: "", disabled: true },
  { label: "Operator", value: "operator" },
  { label: "Sales Representative", value: "sales" },
  { label: "Field Officer", value: "field_officer" },
  { label: "Other", value: "other" },
];

const statusOptions = [
  { label: "Select current status", value: "", disabled: true },
  { label: "Employed", value: "employed" },
  { label: "Unemployed", value: "unemployed" },
  { label: "Student / Fresher", value: "fresher" },
];

function JoinUsForm() {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    contact: '',
    currStatus: '',
    position: '',
    resume: null,
    message: '',
  });

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: files ? files[0] : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = new FormData();
      payload.append("name", formData.name);
      payload.append("email", formData.email);
      payload.append("contactNo", formData.contact);
      payload.append("status", formData.currStatus);
      payload.append("position", formData.position);
      payload.append("message", formData.message);
      if (formData.resume) {
        payload.append("cv", formData.resume);
      }

      const res = await fetch("/api/careersForm", {
        method: "POST",
        body: payload,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");

      alert("Application submitted successfully!");
      setFormData({
        name: "",
        email: "",
        contact: "",
        currStatus: "",
        position: "",
        resume: null,
        message: "",
      });
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='min-h-[calc(100dvh-4rem)] flex flex-col justify-center py-8 px-4 bg-linear-155 from-blue-500 from-50% to-white to-50%'>

      <div className='w-full max-w-2xl mx-auto'>
        <form onSubmit={handleSubmit} className='border border-blue-700 rounded-lg bg-white shadow-2xl shadow-blue-700'>

          <h3 className='text-base md:text-3xl font-semibold text-center my-6 whitespace-nowrap'>
            Work with us — Express Pesticides Pvt Ltd
          </h3>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 p-6'>
            <InputField
              label='Name'
              name='name'
              value={formData.name}
              onChange={handleChange}
              placeholder='Enter your full name'
              required
            />

            <InputField
              label='Email'
              name='email'
              type='email'
              value={formData.email}
              onChange={handleChange}
              placeholder='you@example.com'
              required
            />

            <InputField
              label='Contact No'
              name='contact'
              type='tel'
              value={formData.contact}
              onChange={handleChange}
              placeholder='+91 98765 43210'
              required
            />

            <SelectField
              label='Current Status'
              name='currStatus'
              value={formData.currStatus}
              onChange={handleChange}
              options={statusOptions}
              required
            />

            <SelectField
              label='Which position applying for'
              name='position'
              value={formData.position}
              onChange={handleChange}
              options={positionsOptions}
              required
            />

            <InputField
              type='file'
              label='Upload CV'
              name='resume'
              onChange={handleChange}
              accept='.pdf,.doc,.docx'
              selected={formData?.resume}
            // required
            />

            <div className='col-span-full grid gap-1'>
              <label htmlFor="message" className='text-sm font-medium'>
                Type your Message <span className='text-red-600 text-base'>*</span>
              </label>
              <textarea
                name="message"
                id="message"
                rows={3}
                value={formData.message}
                onChange={handleChange}
                placeholder='Tell us briefly about your experience...'
                className='input p-2 border rounded'
              />
            </div>

            <div className='col-span-full mt-2'>
              <button
                type='submit'
                className='w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-4 rounded transition cursor-pointer'
              >
                Submit Application
              </button>
            </div>

          </div>
        </form>
      </div>
    </div>
  );
}

export default JoinUsForm;

function InputField({ label = '', name = '', type = 'text', selected, ...props }) {
  return (
    <div className='grid gap-1'>
      <label htmlFor={name} className='text-sm font-medium'>
        {label}{props.required && <span className='text-red-600 text-base'>*</span>}
      </label>
      <input
        type={type}
        id={name}
        name={name}
        className={`input border rounded ${type !== 'file' ? 'p-2!' : 'p-0!'}`}
        {...props}
      />
    </div>
  );
}

function SelectField({ label = '', name = '', options = [], ...props }) {
  return (
    <div className='grid gap-1'>
      <label htmlFor={name} className='text-sm font-medium'>
        {label}
      </label>
      <select
        id={name}
        name={name}
        className='input p-2! border rounded bg-white'
        {...props}
      >
        {options.map((opt, idx) => (
          <option key={idx} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
