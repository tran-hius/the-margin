import React from 'react';
import { PostEditor } from '../../components/admin/PostEditor';
import { useLanguage } from '../../context/LanguageContext';

export const CreatePostPage: React.FC = () => {
  const { language } = useLanguage();
  const isVi = language === 'vi';

  return (
    <div className="space-y-4">
      <div className="border-b border-[#E4E4DC] pb-4">
        <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block">
          {isVi ? 'Phòng Biên Tập' : 'Editorial Studio'}
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215]">
          {isVi ? 'Soạn Thảo Bài Viết Mới' : 'Compose New Dispatch'}
        </h1>
      </div>

      <PostEditor mode="create" />
    </div>
  );
};
