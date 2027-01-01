import { FormEvent, useEffect, useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  DevelopmentWork,
  EmployeeRecord,
  MemberRecord,
  PortalState,
  VillageStats,
  WardRecord,
} from '../../data/types';

export type RecordsSection = 'wards' | 'members' | 'employees' | 'budget';

interface RecordsEditorProps {
  section: RecordsSection;
  state: PortalState;
  onUpdateStats: (stats: VillageStats) => void;
  onAddWard: (ward: WardRecord) => void;
  onUpdateWard: (ward: WardRecord) => void;
  onDeleteWard: (id: string) => void;
  onAddMember: (member: MemberRecord) => void;
  onUpdateMember: (member: MemberRecord) => void;
  onDeleteMember: (id: string) => void;
  onAddEmployee: (employee: EmployeeRecord) => void;
  onUpdateEmployee: (employee: EmployeeRecord) => void;
  onDeleteEmployee: (id: string) => void;
  onUpdateWork: (work: DevelopmentWork) => void;
}

export function RecordsEditor({
  section,
  state,
  onUpdateStats,
  onAddWard,
  onUpdateWard,
  onDeleteWard,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
  onAddEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
  onUpdateWork,
}: RecordsEditorProps) {
  const [statsDraft, setStatsDraft] = useState<VillageStats>(state.stats);
  const [workDrafts, setWorkDrafts] = useState<Record<string, { status: string; detailLine: string }>>({});

  useEffect(() => {
    setStatsDraft(state.stats);
  }, [state.stats]);

  useEffect(() => {
    const next: Record<string, { status: string; detailLine: string }> = {};
    for (const work of state.works) {
      next[work.id] = { status: work.status, detailLine: work.detailLine };
    }
    setWorkDrafts(next);
  }, [state.works]);

  const [newWardNo, setNewWardNo] = useState('');
  const [newWardArea, setNewWardArea] = useState('');
  const [newWardMember, setNewWardMember] = useState('');
  const [newWardPop, setNewWardPop] = useState('');
  const [newWardContact, setNewWardContact] = useState('');
  const [editingWard, setEditingWard] = useState<WardRecord | null>(null);

  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<MemberRecord['role']>('Member');
  const [newMemberWard, setNewMemberWard] = useState('Ward 01');
  const [newMemberPhone, setNewMemberPhone] = useState('');
  const [editingMember, setEditingMember] = useState<MemberRecord | null>(null);

  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpDesignation, setNewEmpDesignation] = useState('');
  const [newEmpMobile, setNewEmpMobile] = useState('');
  const [newEmpEmail, setNewEmpEmail] = useState('');
  const [editingEmployee, setEditingEmployee] = useState<EmployeeRecord | null>(null);

  const handleSaveStats = (e: FormEvent) => {
    e.preventDefault();
    onUpdateStats(statsDraft);
  };

  const handleAddWard = (e: FormEvent) => {
    e.preventDefault();
    if (!newWardNo.trim() || !newWardArea.trim()) return;
    onAddWard({
      id: `w-${Date.now()}`,
      wardNo: newWardNo.trim(),
      wardNoMr: newWardNo.trim().replace('Ward', 'प्रभाग'),
      area: newWardArea.trim(),
      memberName: newWardMember.trim() || 'Pending',
      population: newWardPop.trim() || '—',
      contact: newWardContact.trim() || '—',
    });
    setNewWardNo('');
    setNewWardArea('');
    setNewWardMember('');
    setNewWardPop('');
    setNewWardContact('');
  };

  const handleSaveWardEdit = () => {
    if (!editingWard || !editingWard.wardNo.trim() || !editingWard.area.trim()) return;
    onUpdateWard({
      ...editingWard,
      wardNo: editingWard.wardNo.trim(),
      wardNoMr: editingWard.wardNo.trim().replace('Ward', 'प्रभाग'),
      area: editingWard.area.trim(),
      memberName: editingWard.memberName.trim() || 'Pending',
      population: editingWard.population.trim() || '—',
      contact: editingWard.contact.trim() || '—',
    });
    setEditingWard(null);
  };

  const handleAddMember = (e: FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    const roleMr =
      newMemberRole === 'Sarpanch'
        ? 'सरपंच'
        : newMemberRole === 'Deputy Sarpanch'
        ? 'उपसरपंच'
        : 'सदस्य';
    onAddMember({
      id: `m-${Date.now()}`,
      name: newMemberName.trim(),
      role: newMemberRole,
      roleMr,
      ward: newMemberWard,
      contact: newMemberPhone.trim() || '—',
      email: '',
    });
    setNewMemberName('');
    setNewMemberPhone('');
  };

  const handleSaveMemberEdit = () => {
    if (!editingMember || !editingMember.name.trim()) return;
    const roleMr =
      editingMember.role === 'Sarpanch'
        ? 'सरपंच'
        : editingMember.role === 'Deputy Sarpanch'
        ? 'उपसरपंच'
        : 'सदस्य';
    onUpdateMember({
      ...editingMember,
      name: editingMember.name.trim(),
      roleMr,
      ward: editingMember.ward.trim() || 'Ward 01',
      contact: editingMember.contact.trim() || '—',
    });
    setEditingMember(null);
  };

  const handleAddEmployee = (e: FormEvent) => {
    e.preventDefault();
    if (!newEmpName.trim() || !newEmpDesignation.trim()) return;
    onAddEmployee({
      id: `e-${Date.now()}`,
      name: newEmpName.trim(),
      designation: newEmpDesignation.trim(),
      designationMr: newEmpDesignation.trim(),
      mobile: newEmpMobile.trim() || '—',
      email: newEmpEmail.trim() || '—',
    });
    setNewEmpName('');
    setNewEmpDesignation('');
    setNewEmpMobile('');
    setNewEmpEmail('');
  };

  const handleSaveEmployeeEdit = () => {
    if (!editingEmployee || !editingEmployee.name.trim() || !editingEmployee.designation.trim())
      return;
    onUpdateEmployee({
      ...editingEmployee,
      name: editingEmployee.name.trim(),
      designation: editingEmployee.designation.trim(),
      designationMr: editingEmployee.designation.trim(),
      mobile: editingEmployee.mobile.trim() || '—',
      email: editingEmployee.email.trim() || '—',
    });
    setEditingEmployee(null);
  };

  const statFields: { key: keyof VillageStats; label: string; mono?: boolean }[] = [
    { key: 'totalPopulation', label: 'Total Population', mono: true },
    { key: 'maleCount', label: 'Male', mono: true },
    { key: 'femaleCount', label: 'Female', mono: true },
    { key: 'householdsAndWards', label: 'Households & Wards' },
    { key: 'schoolsAndAnganwadi', label: 'Schools' },
    { key: 'totalArea', label: 'Total Area' },
    { key: 'categorySC', label: 'SC Population', mono: true },
    { key: 'categoryST', label: 'ST Population', mono: true },
    { key: 'categoryOBC', label: 'OBC / NT', mono: true },
    { key: 'categoryGeneral', label: 'General', mono: true },
  ];

  /* 1. Wards */
  if (section === 'wards') {
    return (
      <section className="bg-light-surface border border-light-outline-variant rounded-[10px] overflow-hidden">
        <div className="p-4 border-b border-light-outline-variant flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-light-primary">Ward Directory</h2>
            <p className="text-[12px] text-light-on-surface-variant">
              Add, edit, or remove wards displayed on the public Village &amp; Wards page.
            </p>
          </div>
          <span className="font-mono text-[12px] text-light-outline tabular-nums">
            {state.wards.length} Wards
          </span>
        </div>

        {state.wards.length === 0 ? (
          <p className="p-8 text-center text-[13px] text-light-on-surface-variant">
            No wards added yet. Use the form below to add Ward 01, Ward 02, etc.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-2.5 text-[11px] font-semibold">Ward</th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold">Area / Locality</th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold">Ward Member</th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold text-right">Population</th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold">Contact</th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant text-[13px]">
                {state.wards.map((ward) => {
                  const isEditing = editingWard?.id === ward.id;
                  if (isEditing && editingWard) {
                    return (
                      <tr key={ward.id} className="bg-light-surface-container-low">
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label="Edit ward number"
                            value={editingWard.wardNo}
                            onChange={(e) =>
                              setEditingWard({ ...editingWard, wardNo: e.target.value })
                            }
                            className="w-24 px-2 py-1 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px] font-mono"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label="Edit ward area"
                            value={editingWard.area}
                            onChange={(e) =>
                              setEditingWard({ ...editingWard, area: e.target.value })
                            }
                            className="w-full min-w-[120px] px-2 py-1 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px]"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label="Edit ward member"
                            value={editingWard.memberName}
                            onChange={(e) =>
                              setEditingWard({ ...editingWard, memberName: e.target.value })
                            }
                            className="w-full min-w-[120px] px-2 py-1 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px]"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="text"
                            aria-label="Edit ward population"
                            value={editingWard.population}
                            onChange={(e) =>
                              setEditingWard({ ...editingWard, population: e.target.value })
                            }
                            className="w-20 px-2 py-1 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px] font-mono text-right"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label="Edit ward contact"
                            value={editingWard.contact}
                            onChange={(e) =>
                              setEditingWard({ ...editingWard, contact: e.target.value })
                            }
                            className="w-28 px-2 py-1 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px] font-mono"
                          />
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={handleSaveWardEdit}
                              aria-label="Save ward changes"
                              className="p-1.5 rounded-[6px] bg-light-primary text-light-on-primary cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingWard(null)}
                              aria-label="Cancel editing ward"
                              className="p-1.5 rounded-[6px] border border-light-outline-variant text-light-on-surface cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }
                  return (
                    <tr key={ward.id}>
                      <td className="px-4 py-2.5 font-mono text-[12px] text-light-primary whitespace-nowrap">
                        {ward.wardNo}
                      </td>
                      <td className="px-4 py-2.5">{ward.area}</td>
                      <td className="px-4 py-2.5">{ward.memberName}</td>
                      <td className="px-4 py-2.5 font-mono text-[12px] text-right tabular-nums">
                        {ward.population}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[12px] tabular-nums whitespace-nowrap">
                        {ward.contact}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingWard({ ...ward })}
                            aria-label={`Edit ${ward.wardNo}`}
                            className="p-1.5 rounded-[6px] text-light-primary hover:bg-light-surface-container cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteWard(ward.id)}
                            aria-label={`Remove ${ward.wardNo}`}
                            className="p-1.5 rounded-[6px] text-light-error hover:bg-light-error-container/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <form
          onSubmit={handleAddWard}
          className="p-4 bg-light-surface-container-low border-t border-light-outline-variant flex flex-col gap-2.5"
        >
          <p className="text-[12px] font-semibold text-light-primary">Add New Ward</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <input
              type="text"
              required
              value={newWardNo}
              onChange={(e) => setNewWardNo(e.target.value)}
              placeholder="Ward No. (e.g. Ward 01)"
              className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
            />
            <input
              type="text"
              required
              value={newWardArea}
              onChange={(e) => setNewWardArea(e.target.value)}
              placeholder="Area / Locality"
              className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
            />
            <input
              type="text"
              value={newWardMember}
              onChange={(e) => setNewWardMember(e.target.value)}
              placeholder="Ward Member Name"
              className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
            />
            <input
              type="text"
              value={newWardPop}
              onChange={(e) => setNewWardPop(e.target.value)}
              placeholder="Population"
              className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px] font-mono"
            />
            <input
              type="text"
              value={newWardContact}
              onChange={(e) => setNewWardContact(e.target.value)}
              placeholder="Contact Phone"
              className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px] font-mono"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-[7px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Ward
            </button>
          </div>
        </form>
      </section>
    );
  }

  /* 2. Elected Members */
  if (section === 'members') {
    return (
      <section className="bg-light-surface border border-light-outline-variant rounded-[10px] overflow-hidden">
        <div className="p-4 border-b border-light-outline-variant flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-light-primary">
              Elected Members (Sarpanch &amp; Ward Members)
            </h2>
            <p className="text-[12px] text-light-on-surface-variant">
              Use the pencil icon to update names, roles, wards, or phone numbers.
            </p>
          </div>
          <span className="font-mono text-[12px] text-light-outline tabular-nums">
            {state.members.length} Total
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container border-b border-light-outline-variant">
              <tr>
                <th className="px-4 py-2.5 text-[11px] font-semibold">Name</th>
                <th className="px-4 py-2.5 text-[11px] font-semibold">Role</th>
                <th className="px-4 py-2.5 text-[11px] font-semibold">Ward</th>
                <th className="px-4 py-2.5 text-[11px] font-semibold">Phone</th>
                <th className="px-4 py-2.5 text-[11px] font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant text-[13px]">
              {state.members.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-light-on-surface-variant">
                    No elected members added yet.
                  </td>
                </tr>
              ) : (
                state.members.map((member) => {
                  const isEditing = editingMember?.id === member.id;
                  if (isEditing && editingMember) {
                    return (
                      <tr key={member.id} className="bg-light-surface-container-low">
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label="Edit member name"
                            value={editingMember.name}
                            onChange={(e) =>
                              setEditingMember({ ...editingMember, name: e.target.value })
                            }
                            className="w-full min-w-[140px] px-2 py-1 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px]"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <select
                            aria-label="Edit member role"
                            value={editingMember.role}
                            onChange={(e) =>
                              setEditingMember({
                                ...editingMember,
                                role: e.target.value as MemberRecord['role'],
                              })
                            }
                            className="px-2 py-1 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px]"
                          >
                            <option value="Sarpanch">Sarpanch</option>
                            <option value="Deputy Sarpanch">Deputy Sarpanch</option>
                            <option value="Member">Member</option>
                          </select>
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label="Edit member ward"
                            value={editingMember.ward}
                            onChange={(e) =>
                              setEditingMember({ ...editingMember, ward: e.target.value })
                            }
                            className="w-24 px-2 py-1 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px]"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label="Edit member phone"
                            value={editingMember.contact}
                            onChange={(e) =>
                              setEditingMember({ ...editingMember, contact: e.target.value })
                            }
                            className="w-32 px-2 py-1 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px] font-mono"
                          />
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={handleSaveMemberEdit}
                              aria-label="Save member changes"
                              className="p-1.5 rounded-[6px] bg-light-primary text-light-on-primary cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingMember(null)}
                              aria-label="Cancel editing member"
                              className="p-1.5 rounded-[6px] border border-light-outline-variant text-light-on-surface cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }
                  return (
                    <tr key={member.id}>
                      <td className="px-4 py-2.5 font-medium text-light-on-surface">
                        {member.name}
                      </td>
                      <td className="px-4 py-2.5 text-light-secondary font-medium">
                        {member.role}
                      </td>
                      <td className="px-4 py-2.5">{member.ward}</td>
                      <td className="px-4 py-2.5 font-mono text-[12px] tabular-nums whitespace-nowrap">
                        {member.contact}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingMember({ ...member })}
                            aria-label={`Edit ${member.name}`}
                            className="p-1.5 rounded-[6px] text-light-primary hover:bg-light-surface-container cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteMember(member.id)}
                            aria-label={`Remove ${member.name}`}
                            className="p-1.5 rounded-[6px] text-light-error hover:bg-light-error-container/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <form
          onSubmit={handleAddMember}
          className="p-4 bg-light-surface-container-low border-t border-light-outline-variant flex flex-col gap-2.5"
        >
          <p className="text-[12px] font-semibold text-light-primary">Add Elected Member</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <input
              type="text"
              required
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              placeholder="Full Name"
              className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
            />
            <select
              value={newMemberRole}
              onChange={(e) => setNewMemberRole(e.target.value as MemberRecord['role'])}
              className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
            >
              <option value="Sarpanch">Sarpanch</option>
              <option value="Deputy Sarpanch">Deputy Sarpanch</option>
              <option value="Member">Member</option>
            </select>
            <input
              type="text"
              value={newMemberWard}
              onChange={(e) => setNewMemberWard(e.target.value)}
              placeholder="Ward No."
              className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
            />
            <input
              type="text"
              value={newMemberPhone}
              onChange={(e) => setNewMemberPhone(e.target.value)}
              placeholder="Phone Number"
              className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px] font-mono"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-[7px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Member
            </button>
          </div>
        </form>
      </section>
    );
  }

  /* 3. Staff / Employees */
  if (section === 'employees') {
    return (
      <section className="bg-light-surface border border-light-outline-variant rounded-[10px] overflow-hidden">
        <div className="p-4 border-b border-light-outline-variant flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-light-primary">
              Office Staff &amp; Employees
            </h2>
            <p className="text-[12px] text-light-on-surface-variant">
              Use the pencil icon to update staff names, roles, phone numbers, or emails.
            </p>
          </div>
          <span className="font-mono text-[12px] text-light-outline tabular-nums">
            {state.employees.length} Staff
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container border-b border-light-outline-variant">
              <tr>
                <th className="px-4 py-2.5 text-[11px] font-semibold">Full Name</th>
                <th className="px-4 py-2.5 text-[11px] font-semibold">Designation</th>
                <th className="px-4 py-2.5 text-[11px] font-semibold">Mobile</th>
                <th className="px-4 py-2.5 text-[11px] font-semibold">Email</th>
                <th className="px-4 py-2.5 text-[11px] font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant text-[13px]">
              {state.employees.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-light-on-surface-variant">
                    No staff records added yet.
                  </td>
                </tr>
              ) : (
                state.employees.map((emp) => {
                  const isEditing = editingEmployee?.id === emp.id;
                  if (isEditing && editingEmployee) {
                    return (
                      <tr key={emp.id} className="bg-light-surface-container-low">
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label="Edit staff name"
                            value={editingEmployee.name}
                            onChange={(e) =>
                              setEditingEmployee({ ...editingEmployee, name: e.target.value })
                            }
                            className="w-full min-w-[130px] px-2 py-1 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px]"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label="Edit staff designation"
                            value={editingEmployee.designation}
                            onChange={(e) =>
                              setEditingEmployee({
                                ...editingEmployee,
                                designation: e.target.value,
                              })
                            }
                            className="w-full min-w-[120px] px-2 py-1 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px]"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label="Edit staff mobile"
                            value={editingEmployee.mobile}
                            onChange={(e) =>
                              setEditingEmployee({ ...editingEmployee, mobile: e.target.value })
                            }
                            className="w-28 px-2 py-1 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px] font-mono"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label="Edit staff email"
                            value={editingEmployee.email}
                            onChange={(e) =>
                              setEditingEmployee({ ...editingEmployee, email: e.target.value })
                            }
                            className="w-full min-w-[140px] px-2 py-1 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px]"
                          />
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={handleSaveEmployeeEdit}
                              aria-label="Save staff changes"
                              className="p-1.5 rounded-[6px] bg-light-primary text-light-on-primary cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingEmployee(null)}
                              aria-label="Cancel editing staff"
                              className="p-1.5 rounded-[6px] border border-light-outline-variant text-light-on-surface cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }
                  return (
                    <tr key={emp.id}>
                      <td className="px-4 py-2.5 font-medium text-light-on-surface">{emp.name}</td>
                      <td className="px-4 py-2.5">{emp.designation}</td>
                      <td className="px-4 py-2.5 font-mono text-[12px] tabular-nums whitespace-nowrap">
                        {emp.mobile}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[12px] whitespace-nowrap">
                        {emp.email}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingEmployee({ ...emp })}
                            aria-label={`Edit ${emp.name}`}
                            className="p-1.5 rounded-[6px] text-light-primary hover:bg-light-surface-container cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEmployee(emp.id)}
                            aria-label={`Remove ${emp.name}`}
                            className="p-1.5 rounded-[6px] text-light-error hover:bg-light-error-container/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <form
          onSubmit={handleAddEmployee}
          className="p-4 bg-light-surface-container-low border-t border-light-outline-variant flex flex-col gap-2.5"
        >
          <p className="text-[12px] font-semibold text-light-primary">Add Staff Member</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <input
              type="text"
              required
              value={newEmpName}
              onChange={(e) => setNewEmpName(e.target.value)}
              placeholder="Full Name"
              className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
            />
            <input
              type="text"
              required
              value={newEmpDesignation}
              onChange={(e) => setNewEmpDesignation(e.target.value)}
              placeholder="Role (e.g. Gramsevak, Clerk)"
              className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
            />
            <input
              type="text"
              value={newEmpMobile}
              onChange={(e) => setNewEmpMobile(e.target.value)}
              placeholder="Mobile Number"
              className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px] font-mono"
            />
            <input
              type="email"
              value={newEmpEmail}
              onChange={(e) => setNewEmpEmail(e.target.value)}
              placeholder="Email (optional)"
              className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-[7px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Staff
            </button>
          </div>
        </form>
      </section>
    );
  }

  /* 4. Stats & Works (budget fields removed) */
  return (
    <div className="flex flex-col gap-5">
      <form
        onSubmit={handleSaveStats}
        className="bg-light-surface border border-light-outline-variant rounded-[10px] p-5 flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
          <div>
            <h2 className="text-[15px] font-semibold text-light-primary">
              Population &amp; Village Figures
            </h2>
            <p className="text-[12px] text-light-on-surface-variant">
              Shown on Home and Village Profile pages.
            </p>
          </div>
          <button
            type="submit"
            className="px-4 py-1.5 rounded-[7px] bg-light-primary text-light-on-primary text-[12px] font-semibold hover:opacity-90 cursor-pointer"
          >
            Save Figures
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {statFields.map((field) => (
            <label
              key={field.key}
              className="flex flex-col gap-1 text-[12px] font-medium text-light-on-surface"
            >
              {field.label}
              <input
                type="text"
                value={statsDraft[field.key]}
                onChange={(e) =>
                  setStatsDraft((prev) => ({ ...prev, [field.key]: e.target.value }))
                }
                className={`px-3 py-2 rounded-[7px] border border-light-outline-variant text-[13px] tabular-nums ${
                  field.mono ? 'font-mono' : ''
                }`}
              />
            </label>
          ))}
        </div>
      </form>

      <section className="bg-light-surface border border-light-outline-variant rounded-[10px] p-5 flex flex-col gap-4">
        <div>
          <h2 className="text-[15px] font-semibold text-light-primary">Development Works</h2>
          <p className="text-[12px] text-light-on-surface-variant">
            Update status for active village development projects.
          </p>
        </div>
        {state.works.length === 0 ? (
          <p className="p-6 text-center text-[13px] text-light-on-surface-variant rounded-[8px] bg-light-surface-container-low border border-light-outline-variant">
            No development works added yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {state.works.map((work) => {
              const draft = workDrafts[work.id] || {
                status: work.status,
                detailLine: work.detailLine,
              };
              const isDirty =
                draft.status !== work.status || draft.detailLine !== work.detailLine;
              return (
                <div
                  key={work.id}
                  className="p-4 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2"
                >
                  <p className="text-[13px] font-semibold text-light-on-surface">{work.titleEn}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setWorkDrafts((prev) => ({
                          ...prev,
                          [work.id]: { ...draft, status: e.target.value },
                        }))
                      }
                      className="px-3 py-1.5 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
                    >
                      <option value="Completed">Completed</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Planned">Planned</option>
                    </select>
                    <input
                      type="text"
                      value={draft.detailLine}
                      onChange={(e) =>
                        setWorkDrafts((prev) => ({
                          ...prev,
                          [work.id]: { ...draft, detailLine: e.target.value },
                        }))
                      }
                      className="px-3 py-1.5 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
                    />
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      disabled={!isDirty}
                      onClick={() =>
                        onUpdateWork({
                          ...work,
                          status: draft.status,
                          detailLine: draft.detailLine.trim(),
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[7px] bg-light-primary text-light-on-primary text-[11px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Save Work
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
