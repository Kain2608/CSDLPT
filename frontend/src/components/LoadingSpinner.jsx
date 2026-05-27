import React from 'react';

const LoadingSpinner = ({ message = 'Đang tải...' }) => {
  return (
    <div className="flex flex-col items-center justify-center p-8">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-red-500 border-t-transparent"></div>
      <p className="mt-4 text-gray-600 font-medium text-sm">{message}</p>
    </div>
  );
};

export default LoadingSpinner;
