import classNames from 'classnames';

type Props = {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
  layoutClassName?: string;
};

function FormField({
  label,
  htmlFor,
  children,
  className,
  layoutClassName = 'w-75 mb-5 mr-20',
}: Props) {
  return (
    <div className={classNames(layoutClassName, className)}>
      <label htmlFor={htmlFor} className="block text-base mb-3.75">
        {label}
      </label>
      {children}
    </div>
  );
}

export default FormField;
