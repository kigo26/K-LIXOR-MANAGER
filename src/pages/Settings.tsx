import React, { useState, useEffect } from "react";
import { collection, getDocs, updateDoc, doc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../lib/AuthContext";
import {
  Shield,
  ShieldAlert,
  UserCog,
  User,
  Save,
  Loader2,
  Settings as SettingsIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { User as UserType } from "../types";

const ROLES = [
  {
    id: "owner",
    label: "Owner",
    icon: Shield,
    description: "Full access to all features and settings.",
  },
  {
    id: "manager",
    label: "Manager",
    icon: ShieldAlert,
    description: "Can manage inventory, shifts, and reports.",
  },
  {
    id: "attendant",
    label: "Attendant",
    icon: User,
    description: "Can process sales and do stock takes.",
  },
];

export function Settings() {
  const { user } = useAuth();
  const [users, setUsers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, "users"));
      const fetchedUsers: UserType[] = [];
      querySnapshot.forEach((doc) => {
        fetchedUsers.push({ id: doc.id, ...doc.data() } as UserType);
      });
      setUsers(fetchedUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast.error("Failed to load team members");
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    if (user?.role !== "owner") {
      toast.error("Only owners can manage staff roles.");
      return;
    }

    if (user.id === userId && newRole !== "owner") {
      toast.error("You cannot remove your own owner status.");
      return;
    }

    setUpdatingId(userId);
    try {
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, { role: newRole });
      setUsers(
        users.map((u) =>
          u.id === userId ? { ...u, role: newRole as any } : u,
        ),
      );
      toast.success("Staff role updated successfully");
    } catch (error) {
      console.error("Error updating role:", error);
      toast.error("Failed to update role");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto flex flex-col h-full">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-display font-bold text-white tracking-tight flex items-center gap-3">
            <SettingsIcon className="text-[#FFB84C]" size={32} />
            Settings
          </h1>
          <p className="text-[10px] uppercase tracking-widest text-[#00D4A5] font-bold mt-1">
            System Configuration
          </p>
        </div>
      </header>

      <div className="flex-1 overflow-auto bg-white/5 border border-white/10 rounded-3xl p-6 custom-scrollbar">
        <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
          <UserCog size={20} className="text-[#00D4A5]" />
          Staff Management
        </h2>
        <p className="text-sm text-white/60 mb-8">
          Manage your team members and assign access roles.
        </p>

        {loading ? (
          <div className="flex justify-center items-center py-20 text-white/40 font-bold uppercase tracking-widest text-[10px]">
            Loading staff list...
          </div>
        ) : (
          <div className="space-y-4">
            {users.map((member, i) => (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                key={member.id}
                className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col md:flex-row gap-6 items-start md:items-center justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#00D4A5] to-[#FFB84C] p-[2px] shadow-lg">
                    <div className="w-full h-full rounded-full bg-[#081C24] flex items-center justify-center font-bold text-white tracking-wider">
                      {member.name.substring(0, 2).toUpperCase()}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-white font-bold text-lg">
                      {member.name}
                    </h3>
                    <p className="text-white/60 text-xs font-mono">
                      {member.email}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto items-start sm:items-center">
                  <div className="flex flex-wrap gap-2">
                    {ROLES.map((role) => {
                      const isActive = member.role === role.id;
                      const Icon = role.icon;
                      return (
                        <button
                          key={role.id}
                          disabled={
                            user?.role !== "owner" ||
                            updatingId === member.id ||
                            (user?.id === member.id && role.id !== "owner")
                          }
                          onClick={() => handleRoleChange(member.id, role.id)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                            isActive
                              ? "bg-[#00D4A5]/20 text-[#00D4A5] border border-[#00D4A5]/30"
                              : "bg-white/5 text-white/60 border border-white/10 hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          {updatingId === member.id && !isActive ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Icon size={14} />
                          )}
                          {role.label}
                        </button>
                      );
                    })}
                  </div>
                  {member.id === user?.id && (
                    <span className="text-[10px] uppercase font-bold text-[#FFB84C] tracking-widest px-2 py-1 bg-[#FFB84C]/10 rounded border border-[#FFB84C]/20 self-start sm:self-auto">
                      You
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
