import { Button } from "@/components/ui/button";
import { X, MessageSquarePlus, Trash2, Moon, Sun, MessageSquare } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "./theme-provider";
import { conversationStorage, type Conversation } from "@/lib/conversation-storage";
import { useState, useEffect } from "react";

interface SidebarMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onNewChat: () => void;
  onLoadConversation?: (conversationId: string) => void;
}

export function SidebarMenu({ isOpen, onClose, onNewChat, onLoadConversation }: SidebarMenuProps) {
  const { theme, setTheme } = useTheme();
  const [conversations, setConversations] = useState<Conversation[]>([]);

  // Load conversations when sidebar opens
  useEffect(() => {
    if (isOpen) {
      loadConversations();
    }
  }, [isOpen]);

  const loadConversations = async () => {
    try {
      const allConversations = await conversationStorage.getAllConversations();
      setConversations(allConversations);
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  };

  const handleNewChat = () => {
    onNewChat();
    onClose();
  };

  const handleLoadConversation = (conversationId: string) => {
    if (onLoadConversation) {
      onLoadConversation(conversationId);
      onClose();
    }
  };

  const handleDeleteConversation = async (conversationId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    try {
      await conversationStorage.deleteConversation(conversationId);
      await loadConversations(); // Refresh the list
    } catch (error) {
      console.error('Failed to delete conversation:', error);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
            data-testid="sidebar-backdrop"
          />
          
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed top-0 right-0 bottom-0 w-[280px] bg-card border-l border-card-border shadow-2xl z-50 flex flex-col"
            dir="rtl"
            data-testid="sidebar-menu"
          >
            <div className="flex items-center justify-between p-4 border-b border-card-border">
              <h2 className="text-lg font-bold text-card-foreground">القائمة</h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="hover-elevate active-elevate-2"
                data-testid="button-close-sidebar"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              <Button
                variant="ghost"
                className="w-full justify-start gap-3 hover-elevate active-elevate-2"
                onClick={handleNewChat}
                data-testid="button-new-chat"
              >
                <MessageSquarePlus className="h-5 w-5" />
                <span>محادثة جديدة</span>
              </Button>

              {/* Conversations List */}
              {conversations.length > 0 && (
                <div className="space-y-1 mt-4">
                  <h3 className="text-sm font-medium text-muted-foreground px-2 mb-2">
                    المحادثات المحفوظة
                  </h3>
                  {conversations.map((conversation) => (
                    <div
                      key={conversation.id}
                      className="group relative"
                    >
                      <Button
                        variant="ghost"
                        className="w-full justify-start gap-3 hover-elevate active-elevate-2 pr-10"
                        onClick={() => handleLoadConversation(conversation.id)}
                        title={conversation.title}
                      >
                        <MessageSquare className="h-4 w-4 flex-shrink-0" />
                        <span className="truncate text-sm">
                          {conversation.title}
                        </span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute left-1 top-1/2 -translate-y-1/2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => handleDeleteConversation(conversation.id, e)}
                        title="حذف المحادثة"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-card-border">
                <Button
                  variant="ghost"
                  className="w-full justify-start gap-3 hover-elevate active-elevate-2"
                  onClick={() => {
                    setTheme(theme === "dark" ? "light" : "dark");
                  }}
                  data-testid="button-theme-toggle-sidebar"
                >
                  {theme === "dark" ? (
                    <Sun className="h-5 w-5" />
                  ) : (
                    <Moon className="h-5 w-5" />
                  )}
                  <span>{theme === "dark" ? "الوضع النهاري" : "الوضع الليلي"}</span>
                </Button>
              </div>
            </div>

            <div className="p-4 border-t border-card-border">
              <div className="text-center space-y-2">
                <div className="flex items-center justify-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center border border-primary/30">
                    <span className="text-xs font-bold text-primary">E</span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold bg-gradient-to-r from-primary via-primary to-accent bg-clip-text text-transparent">
                      Elyon V2
                    </p>
                    <p className="text-xs text-muted-foreground">مساعد ذكي متطور</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
