import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, MailX, AlertTriangle } from 'lucide-react';
import { studioApi } from '../../services/studioApi';
import { useLanguage } from '../../context/LanguageContext';

interface NewsletterStatusPageProps {
  action: 'confirm' | 'unsubscribe';
}

export const NewsletterStatusPage: React.FC<NewsletterStatusPageProps> = ({
  action,
}) => {
  const { token = '' } = useParams<{ token: string }>();
  const { language } = useLanguage();
  const isVi = language === 'vi';

  const [state, setState] = useState<'loading' | 'success' | 'error'>('loading');
  const [email, setEmail] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    let active = true;
    const run =
      action === 'confirm'
        ? studioApi.confirmSubscription(token)
        : studioApi.unsubscribe(token);

    run
      .then((res) => {
        if (active) {
          setEmail(res.email);
          setState('success');
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Unable to process request',
          );
          setState('error');
        }
      });

    return () => {
      active = false;
    };
  }, [action, token]);

  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
      {state === 'loading' ? (
        <p className="text-xs font-editorial-mono uppercase tracking-widest text-[#8E8F96]">
          {isVi ? 'Đang xử lý yêu cầu...' : 'Processing your request...'}
        </p>
      ) : state === 'success' ? (
        <>
          {action === 'confirm' ? (
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
          ) : (
            <MailX className="w-10 h-10 text-[#C93B2B] mx-auto" />
          )}
          <h1 className="text-3xl font-bold font-editorial-serif text-[#111215]">
            {action === 'confirm'
              ? isVi
                ? 'Đăng Ký Thành Công!'
                : 'Subscription Confirmed'
              : isVi
                ? 'Đã Hủy Đăng Ký Bản Tin'
                : 'Unsubscribed Successfully'}
          </h1>
          <p className="text-sm font-editorial-serif text-[#585960]">
            {action === 'confirm'
              ? isVi
                ? `Địa chỉ ${email} đã được kích hoạt để nhận bản tin mới từ The Margin.`
                : `${email} is now active and will receive new dispatches from The Margin.`
              : isVi
                ? `Địa chỉ ${email} đã được gỡ khỏi danh sách gửi bản tin.`
                : `${email} has been removed from The Margin mailing list.`}
          </p>
          <div className="pt-2">
            <Link
              to="/blog"
              className="inline-block px-5 py-2.5 bg-[#111215] text-[#FBFBF9] hover:bg-[#C93B2B] text-xs font-semibold uppercase tracking-wider"
            >
              {isVi ? 'Đọc Bài Viết Mới Nhất' : 'Read Latest Essays'}
            </Link>
          </div>
        </>
      ) : (
        <>
          <AlertTriangle className="w-10 h-10 text-[#C93B2B] mx-auto" />
          <h1 className="text-2xl font-bold font-editorial-serif text-[#111215]">
            {isVi ? 'Liên kết không hợp lệ' : 'Invalid or Expired Link'}
          </h1>
          <p className="text-sm font-editorial-serif text-[#585960]">
            {errorMsg}
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-block px-5 py-2.5 bg-[#111215] text-[#FBFBF9] hover:bg-[#C93B2B] text-xs font-semibold uppercase tracking-wider"
            >
              {isVi ? 'Về Trang Chủ' : 'Back to Home'}
            </Link>
          </div>
        </>
      )}
    </div>
  );
};
