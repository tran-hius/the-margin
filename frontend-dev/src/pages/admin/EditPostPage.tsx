import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';
import { PostEditor } from '../../components/admin/PostEditor';

export const EditPostPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { posts, fetchPostById } = useBlog();
  const { language } = useLanguage();
  const isVi = language === 'vi';

  useEffect(() => {
    if (id) {
      void fetchPostById(id);
    }
  }, [id, fetchPostById]);

  const post = posts.find((p) => p.id === id);

  if (!post) {
    return (
      <div className="p-12 bg-[#FFFFFF] border border-[#E4E4DC] text-center space-y-4">
        <AlertCircle className="w-8 h-8 text-[#C93B2B] mx-auto" />
        <h2 className="text-xl font-bold font-editorial-serif text-[#111215]">
          {isVi ? 'Không Tìm Thấy Bài Viết' : 'Dispatch Not Found'}
        </h2>
        <p className="text-sm font-editorial-serif text-[#585960]">
          {isVi
            ? 'Bài viết bạn đang muốn chỉnh sửa không tồn tại trong cơ sở dữ liệu.'
            : 'The article you are attempting to modify does not exist in local records.'}
        </p>
        <div className="pt-2">
          <Link
            to="/admin/posts"
            className="px-4 py-2 bg-[#111215] text-white text-xs uppercase tracking-wider font-semibold inline-block"
          >
            {isVi ? 'Quay Lại Danh Sách Bài Viết' : 'Return to Article Index'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="border-b border-[#E4E4DC] pb-4">
        <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block">
          {isVi ? `Chỉnh Sửa Bài Viết #${post.id}` : `Modifying Dispatch #${post.id}`}
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215]">
          {isVi ? `Chỉnh sửa: ${post.title}` : `Edit: ${post.title}`}
        </h1>
      </div>

      <PostEditor initialPost={post} mode="edit" />
    </div>
  );
};
